import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createHmac } from 'node:crypto';
import { dispatchEmailQueue } from '../_shared/email-queue.ts';

const PLAN_DURATION_DAYS: Record<string, number> = {
  premium_weekly: 7,
  premium_2weeks: 14,
  premium_monthly: 30,
  premium_yearly: 150,
};

/**
 * Paystack webhook. Signed via HMAC-SHA512 over the raw body using the
 * PAYSTACK_SECRET_KEY. Header: `x-paystack-signature`.
 */
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const secret = Deno.env.get('PAYSTACK_SECRET_KEY');
    const raw = await req.text();

    if (secret) {
      const signature = req.headers.get('x-paystack-signature') ?? '';
      const expected = createHmac('sha512', secret).update(raw).digest('hex');
      if (signature !== expected) {
        console.warn('paystack-webhook: signature mismatch');
        return new Response('unauthorized', { status: 401, headers: corsHeaders });
      }
    }

    let payload: Record<string, unknown> = {};
    try { payload = JSON.parse(raw); } catch { /* keep empty */ }

    const event = payload.event as string | undefined;
    const data = (payload.data ?? {}) as Record<string, unknown>;
    const reference = (data.reference as string | undefined) ?? null;
    const paystackStatus = ((data.status as string) ?? '').toLowerCase();

    if (!reference) {
      return json({ ok: true, ignored: 'missing reference' });
    }

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { data: paymentRow } = await admin
      .from('subscription_payments')
      .select('id, user_id, plan_id, status')
      .eq('id', reference)
      .maybeSingle();

    if (!paymentRow) {
      console.warn('paystack-webhook: payment row not found for', reference);
      return json({ ok: true, ignored: 'unknown reference' });
    }

    const status = event === 'charge.success' || paystackStatus === 'success'
      ? 'success'
      : paystackStatus === 'failed' ? 'failed'
      : paystackStatus === 'abandoned' || paystackStatus === 'cancelled' ? 'cancelled'
      : 'pending';

    if (status === 'success' && paymentRow.status !== 'success') {
      const days = PLAN_DURATION_DAYS[paymentRow.plan_id] ?? 30;
      const now = new Date();
      const expiry = new Date(now.getTime() + days * 86_400_000);
      const { data: profile, error: profileError } = await admin.from('profiles').update({
        subscription_type: paymentRow.plan_id,
        subscription_active: true,
        subscription_started_at: now.toISOString(),
        subscription_expiry: expiry.toISOString(),
      }).eq('id', paymentRow.user_id).select('id').maybeSingle();
      if (profileError) throw profileError;
      if (!profile) throw new Error('Profile not found for successful payment');
    }

    const { error: paymentUpdateError } = await admin.from('subscription_payments').update({
      status,
      provider_ref: reference,
      metadata: payload,
    }).eq('id', paymentRow.id);
    if (paymentUpdateError) throw paymentUpdateError;

    if (status === 'success' && paymentRow.status !== 'success') {
      await dispatchEmailQueue('paystack-webhook', true);
    }

    return json({ ok: true, status });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('paystack-webhook error:', msg);
    return json({ ok: false, error: msg }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
