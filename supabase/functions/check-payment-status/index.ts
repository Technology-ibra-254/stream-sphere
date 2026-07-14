import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

/**
 * Called by the client after starting a payment. Reconciles the payment
 * row with IntaSend's live status so activation does not depend solely
 * on webhooks (which can be delayed or blocked).
 *
 * Safe to call repeatedly (polling). Idempotent: only flips a user to
 * premium the first time IntaSend reports success.
 */
const PLAN_DURATION_DAYS: Record<string, number> = {
  premium_2weeks: 14,
  premium_monthly: 30,
  premium_yearly: 150,
};

type JsonRecord = Record<string, unknown>;

const successStates = new Set(['COMPLETE', 'PAID', 'SUCCESS']);
const failedStates = new Set(['FAILED', 'FAILURE']);
const cancelledStates = new Set(['CANCELLED', 'CANCELED']);

const asRecord = (value: unknown): JsonRecord =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as JsonRecord : {};

const asString = (value: unknown): string | null =>
  typeof value === 'string' && value.length > 0 ? value : null;

const extractState = (value: unknown): string => {
  const obj = asRecord(value);
  const invoice = asRecord(obj.invoice);
  return (asString(invoice.state) ?? asString(obj.state) ?? '').toUpperCase();
};

const extractInvoiceId = (value: unknown): string | null => {
  const obj = asRecord(value);
  const invoice = asRecord(obj.invoice);
  return asString(obj.invoice_id) ?? asString(invoice.invoice_id) ?? asString(obj.id) ?? null;
};

const pickInvoice = (payload: unknown): JsonRecord | null => {
  const obj = asRecord(payload);
  const results = Array.isArray(obj.results) ? obj.results.map(asRecord) : [];
  if (results.length === 0) return null;
  return results.find((item) => successStates.has(extractState(item)))
    ?? results.find((item) => ['PROCESSING', 'PENDING', 'RETRY'].includes(extractState(item)))
    ?? results[0];
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: claimData, error: claimErr } = await supabase.auth.getClaims(authHeader.replace('Bearer ', ''));
    if (claimErr || !claimData?.claims) return json({ error: 'Unauthorized' }, 401);
    const userId = claimData.claims.sub as string;

    let body: { paymentId?: string } = {};
    try { body = await req.json(); } catch { /* empty */ }
    if (!body.paymentId) return json({ error: 'paymentId required' }, 400);

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { data: paymentRow, error: fetchErr } = await admin
      .from('subscription_payments')
      .select('id, user_id, plan_id, status, provider_ref, method, metadata')
      .eq('id', body.paymentId)
      .maybeSingle();
    if (fetchErr) throw fetchErr;
    if (!paymentRow) return json({ error: 'Payment not found' }, 404);
    if (paymentRow.user_id !== userId) return json({ error: 'Forbidden' }, 403);

    // Already terminal → return early
    if (paymentRow.status === 'success' || paymentRow.status === 'failed' || paymentRow.status === 'cancelled') {
      return json({ status: paymentRow.status });
    }

    // Ask IntaSend for the live state
    const publicKey = Deno.env.get('INTASEND_PUBLIC_KEY');
    const secretKey = Deno.env.get('INTASEND_SECRET_KEY');
    const base = 'https://api.intasend.com';

    let liveState = '';
    let liveData: JsonRecord | null = null;
    let nextProviderRef = asString(paymentRow.provider_ref);
    const originalMetadata = asRecord(paymentRow.metadata);
    const checkedAt = new Date().toISOString();

    // Search by our api_ref first: this catches card checkouts where the
    // stored provider_ref is a checkout id, not the final invoice id.
    if (secretKey) {
      const res = await fetch(`${base}/api/v1/invoices/?api_ref=${encodeURIComponent(paymentRow.id)}`, {
        headers: { 'Authorization': `Bearer ${secretKey}` },
      });
      if (res.ok) {
        const invoicesData = await res.json();
        const invoice = pickInvoice(invoicesData);
        if (invoice) {
          liveState = extractState(invoice);
          nextProviderRef = extractInvoiceId(invoice) ?? nextProviderRef;
          liveData = {
            ...originalMetadata,
            latest_status: { checked_at: checkedAt, source: 'invoices', state: liveState, invoice },
          };
        }
      } else {
        console.warn('IntaSend invoices non-OK:', res.status, await res.text());
      }
    }

    // Card checkout links expose a checkout-level paid flag via public-key details.
    if (!successStates.has(liveState) && publicKey && paymentRow.provider_ref && originalMetadata.signature) {
      const res = await fetch(`${base}/api/v1/checkout/details/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-IntaSend-Public-API-Key': publicKey,
        },
        body: JSON.stringify({
          checkout_id: paymentRow.provider_ref,
          signature: originalMetadata.signature,
        }),
      });
      if (res.ok) {
        const checkoutData = await res.json();
        const checkout = asRecord(checkoutData);
        const paid = checkout.paid === true || String(checkout.paid).toLowerCase() === 'true';
        liveState = paid ? 'COMPLETE' : (extractState(checkoutData) || liveState);
        liveData = {
          ...originalMetadata,
          latest_status: { checked_at: checkedAt, source: 'checkout_details', state: liveState || 'PENDING', checkout: checkoutData },
        };
      } else {
        console.warn('IntaSend checkout details non-OK:', res.status, await res.text());
      }
    }

    // Fallback for older M-PESA rows where provider_ref is already an invoice_id.
    if (!liveState && secretKey && paymentRow.provider_ref) {
      const res = await fetch(`${base}/api/v1/payment/status/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${secretKey}`,
        },
        body: JSON.stringify({
          invoice_id: paymentRow.provider_ref,
          checkout_id: paymentRow.provider_ref,
        }),
      });
      if (res.ok) {
        liveData = await res.json();
        liveState = extractState(liveData);
        nextProviderRef = extractInvoiceId(liveData) ?? nextProviderRef;
      } else {
        const t = await res.text();
        console.warn('IntaSend status non-OK:', res.status, t);
      }
    }

    if (!liveState && (originalMetadata.paid === true || String(originalMetadata.paid).toLowerCase() === 'true')) {
      liveState = 'COMPLETE';
    }

    const status = successStates.has(liveState)
      ? 'success'
      : failedStates.has(liveState) ? 'failed'
      : cancelledStates.has(liveState) ? 'cancelled'
      : 'pending';

    if (status !== 'pending') {
      await admin.from('subscription_payments').update({
        status,
        provider_ref: nextProviderRef,
        metadata: liveData ?? paymentRow.metadata,
      }).eq('id', paymentRow.id);
    }

    if (status === 'success' && paymentRow.status !== 'success') {
      const days = PLAN_DURATION_DAYS[paymentRow.plan_id] ?? 30;
      const now = new Date();
      const expiry = new Date(now.getTime() + days * 86_400_000);
      await admin.from('profiles').update({
        subscription_type: paymentRow.plan_id,
        subscription_active: true,
        subscription_started_at: now.toISOString(),
        subscription_expiry: expiry.toISOString(),
      }).eq('id', paymentRow.user_id);
    }

    return json({ status, planId: paymentRow.plan_id, state: liveState || 'PENDING' });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('check-payment-status error:', msg);
    return json({ error: msg }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
