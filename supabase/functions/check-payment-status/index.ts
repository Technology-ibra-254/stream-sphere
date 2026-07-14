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
      .select('id, user_id, plan_id, status, provider_ref, metadata')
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
    const keyIsLive = !!(secretKey && /_live_/i.test(secretKey)) || !!(publicKey && /_live_/i.test(publicKey));
    const keyIsTest = !!(secretKey && /_test_/i.test(secretKey)) || !!(publicKey && /_test_/i.test(publicKey));
    const envSetting = (Deno.env.get('INTASEND_ENV') ?? '').toLowerCase();
    const isSandbox = keyIsTest ? true : keyIsLive ? false : envSetting !== 'live';
    const base = isSandbox ? 'https://sandbox.intasend.com' : 'https://payment.intasend.com';

    let liveState = '';
    let liveData: Record<string, unknown> | null = null;
    if (publicKey && secretKey && paymentRow.provider_ref) {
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
        const inv = (liveData?.invoice as { state?: string } | undefined) ?? undefined;
        liveState = (inv?.state ?? (liveData?.state as string) ?? '').toUpperCase();
      } else {
        const t = await res.text();
        console.warn('IntaSend status non-OK:', res.status, t);
      }
    }

    const status = liveState === 'COMPLETE' || liveState === 'PAID' || liveState === 'SUCCESS'
      ? 'success'
      : liveState === 'FAILED' ? 'failed'
      : liveState === 'CANCELLED' ? 'cancelled'
      : 'pending';

    if (status !== 'pending') {
      await admin.from('subscription_payments').update({
        status,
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

    return json({ status, planId: paymentRow.plan_id });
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
