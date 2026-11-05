import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { dispatchEmailQueue } from '../_shared/email-queue.ts';

/**
 * Reconciles a pending subscription payment against Paystack's
 * transaction/verify endpoint. Safe to call repeatedly (polling).
 * Idempotent: only activates Premium the first time Paystack reports success.
 */
const PLAN_DURATION_DAYS: Record<string, number> = {
  premium_weekly: 7,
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

    if (paymentRow.status === 'success' || paymentRow.status === 'failed' || paymentRow.status === 'cancelled') {
      return json({ status: paymentRow.status, planId: paymentRow.plan_id });
    }

    const secretKey = Deno.env.get('PAYSTACK_SECRET_KEY');
    if (!secretKey) return json({ error: 'Payment provider not configured' }, 503);

    // Paystack verify by reference. We use paymentRow.id as the reference on init.
    const reference = paymentRow.provider_ref ?? paymentRow.id;
    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { 'Authorization': `Bearer ${secretKey}` },
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok || !data?.status) {
      console.warn('paystack verify non-OK:', res.status, data);
      return json({ status: 'pending', state: 'PENDING' });
    }

    const paystackStatus = String(data?.data?.status ?? '').toLowerCase();
    const status = paystackStatus === 'success'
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

    if (status !== 'pending') {
      const { error: paymentUpdateError } = await admin.from('subscription_payments').update({
        status,
        provider_ref: reference,
        metadata: data?.data ?? data,
      }).eq('id', paymentRow.id);
      if (paymentUpdateError) throw paymentUpdateError;
    }

    if (status === 'success' && paymentRow.status !== 'success') {
      await dispatchEmailQueue('check-payment-status', true);
    }

    return json({ status, planId: paymentRow.plan_id, state: paystackStatus.toUpperCase() || 'PENDING' });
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
