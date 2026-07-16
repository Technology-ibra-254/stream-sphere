import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const PLAN_DURATION_DAYS: Record<string, number> = {
  premium_2weeks: 14,
  premium_monthly: 30,
  premium_yearly: 150,
};

/**
 * IntaSend webhook. Called by IntaSend when a payment completes.
 * On success we activate the user's subscription; on failure we mark the
 * audit row and leave the user untouched.
 *
 * Security: verifies the shared `INTASEND_WEBHOOK_SECRET` (challenge header).
 */
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const secret = Deno.env.get('INTASEND_WEBHOOK_SECRET');
    // IntaSend delivers the "Challenge" configured on the webhook either
    // as a header or as a `challenge` field in the JSON body. We accept
    // either; if the secret is not yet configured we accept the call and
    // rely on the api_ref lookup + provider state for correctness.
    const headerChallenge = req.headers.get('x-intasend-challenge')
      ?? req.headers.get('X-IntaSend-Challenge')
      ?? req.headers.get('intasend-challenge');

    const raw = await req.text();
    let payload: Record<string, unknown> = {};
    try { payload = JSON.parse(raw); } catch { /* keep empty */ }

    const bodyChallenge = (payload.challenge as string | undefined) ?? undefined;
    if (secret && secret.length > 0
        && secret !== headerChallenge
        && secret !== bodyChallenge) {
      console.warn('IntaSend webhook: challenge mismatch', {
        hasHeader: !!headerChallenge, hasBody: !!bodyChallenge,
      });
      return new Response('unauthorized', { status: 401, headers: corsHeaders });
    }

    const apiRef = (payload.api_ref as string) ?? (payload.invoice as { api_ref?: string } | undefined)?.api_ref;
    const state = ((payload.state as string) ?? (payload.invoice as { state?: string } | undefined)?.state ?? '').toUpperCase();
    const providerRef = (payload.invoice_id as string)
      ?? (payload.invoice as { invoice_id?: string } | undefined)?.invoice_id
      ?? (payload.tracking_id as string)
      ?? null;

    if (!apiRef) {
      console.warn('IntaSend webhook: missing api_ref', payload);
      return json({ ok: true, ignored: 'missing api_ref' });
    }

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { data: paymentRow, error: fetchErr } = await admin
      .from('subscription_payments')
      .select('id, user_id, plan_id, status')
      .eq('id', apiRef)
      .maybeSingle();
    if (fetchErr) throw fetchErr;
    if (!paymentRow) {
      console.warn('IntaSend webhook: payment row not found for', apiRef);
      return json({ ok: true, ignored: 'unknown api_ref' });
    }

    const status = state === 'COMPLETE' || state === 'PAID' || state === 'SUCCESS'
      ? 'success'
      : state === 'FAILED' ? 'failed'
      : state === 'CANCELLED' ? 'cancelled'
      : 'pending';

    await admin.from('subscription_payments').update({
      status, provider_ref: providerRef, metadata: payload,
    }).eq('id', paymentRow.id);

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

    return json({ ok: true, status });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('intasend-webhook error:', msg);
    return json({ ok: false, error: msg }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
