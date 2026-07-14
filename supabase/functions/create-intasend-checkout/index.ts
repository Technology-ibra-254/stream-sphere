import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

// Plan catalog (mirrors src/lib/pricing.ts — server is authoritative for pricing)
const PLANS: Record<string, { priceKes: number; durationDays: number; label: string }> = {
  premium_2weeks: { priceKes: 60, durationDays: 14, label: 'iBlix Premium 2 Weeks' },
  premium_monthly: { priceKes: 180, durationDays: 30, label: 'iBlix Premium Monthly' },
  premium_yearly: { priceKes: 499, durationDays: 150, label: 'iBlix Premium 5 Months' },
};

interface CheckoutBody {
  planId: string;
  method: 'mpesa' | 'card';
  phone?: string;
  amountLocal?: number;
  currency?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    // 1) Auth
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return json({ error: 'Unauthorized' }, 401);
    }
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: claimData, error: claimErr } = await supabase.auth.getClaims(authHeader.replace('Bearer ', ''));
    if (claimErr || !claimData?.claims) return json({ error: 'Unauthorized' }, 401);
    const userId = claimData.claims.sub as string;

    // 2) Validate body
    let body: CheckoutBody;
    try { body = await req.json(); } catch { return json({ error: 'Invalid JSON body' }, 400); }
    const plan = PLANS[body.planId];
    if (!plan) return json({ error: 'Unknown plan' }, 400);
    if (body.method !== 'mpesa' && body.method !== 'card') return json({ error: 'Invalid method' }, 400);
    if (body.method === 'mpesa' && !body.phone) return json({ error: 'Phone required for M-PESA' }, 400);

    // 3) Insert pending payment row (service role bypasses RLS predictably)
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );
    const { data: paymentRow, error: insErr } = await admin
      .from('subscription_payments')
      .insert({
        user_id: userId,
        plan_id: body.planId,
        amount_kes: plan.priceKes,
        amount_local: body.amountLocal ?? null,
        currency: body.currency ?? 'KES',
        provider: 'intasend',
        status: 'pending',
        method: body.method,
      })
      .select('id')
      .single();
    if (insErr) throw insErr;

    // 4) IntaSend integration point
    const publicKey = Deno.env.get('INTASEND_PUBLIC_KEY');
    const secretKey = Deno.env.get('INTASEND_SECRET_KEY');
    if (!publicKey || !secretKey) {
      // Payment provider not yet configured — return a clear, actionable error.
      // No fake payment is created; the pending row remains for audit.
      return json({
        error: 'Payment gateway is not yet configured. IntaSend credentials must be added by the site owner.',
        code: 'provider_not_configured',
        paymentId: paymentRow.id,
      }, 503);
    }

    // Auto-detect environment from key prefix so a mismatched INTASEND_ENV
    // can't cause "Session expired" 401s from IntaSend.
    const keyIsLive = /_live_/i.test(secretKey) || /_live_/i.test(publicKey);
    const keyIsTest = /_test_/i.test(secretKey) || /_test_/i.test(publicKey);
    const envSetting = (Deno.env.get('INTASEND_ENV') ?? '').toLowerCase();
    const isSandbox = keyIsTest ? true : keyIsLive ? false : envSetting !== 'live';
    const base = isSandbox ? 'https://sandbox.intasend.com' : 'https://payment.intasend.com';
    console.log('IntaSend env:', { isSandbox, keyIsLive, keyIsTest, envSetting });
    const apiUrl = body.method === 'mpesa'
      ? `${base}/api/v1/payment/mpesa-stk-push/`
      : `${base}/api/v1/checkout/`;

    const origin = req.headers.get('origin') ?? '';
    const successUrl = `${origin}/payment/success?paymentId=${paymentRow.id}`;

    const payload: Record<string, unknown> = body.method === 'mpesa'
      ? {
          public_key: publicKey,
          amount: plan.priceKes,
          currency: 'KES',
          phone_number: body.phone!.replace(/\s+/g, ''),
          api_ref: paymentRow.id,
          narrative: plan.label,
        }
      : {
          public_key: publicKey,
          amount: plan.priceKes,
          currency: 'KES',
          api_ref: paymentRow.id,
          redirect_url: successUrl,
          method: 'CARD-PAYMENT',
          comment: plan.label,
        };

    const providerRes = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${secretKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!providerRes.ok) {
      const errBody = await providerRes.text();
      await admin.from('subscription_payments')
        .update({ status: 'failed', metadata: { error: errBody } })
        .eq('id', paymentRow.id);
      // Try to surface a friendly reason
      let friendly = 'The payment provider rejected the request.';
      try {
        const parsed = JSON.parse(errBody);
        if (parsed?.detail) friendly = parsed.detail;
        else if (parsed?.errors?.[0]?.detail) friendly = parsed.errors[0].detail;
        else if (parsed?.message) friendly = parsed.message;
      } catch { /* keep default */ }
      return json({ error: friendly, details: errBody, status: providerRes.status }, providerRes.status);
    }


    const providerData = await providerRes.json();
    const providerRef = providerData?.invoice?.invoice_id
      ?? providerData?.id
      ?? providerData?.tracking_id
      ?? null;
    // IntaSend returns the hosted checkout link as `url` for card checkout.
    // Fall back to `invoice.url` and `hosted_url` for defensive parsing across
    // API versions.
    const redirectUrl = providerData?.url
      ?? providerData?.hosted_url
      ?? providerData?.invoice?.url
      ?? null;

    await admin.from('subscription_payments')
      .update({ provider_ref: providerRef, metadata: providerData })
      .eq('id', paymentRow.id);

    // Card checkout MUST have a redirect URL — if we somehow didn't get one,
    // treat it as a provider error rather than silently returning 200.
    if (body.method === 'card' && !redirectUrl) {
      await admin.from('subscription_payments')
        .update({ status: 'failed', metadata: { error: 'No checkout URL from provider', providerData } })
        .eq('id', paymentRow.id);
      return json({
        error: 'Card checkout could not be opened. Please try M-PESA, or try again in a minute.',
        code: 'no_checkout_url',
      }, 502);
    }

    return json({
      providerRef,
      redirectUrl,
      status: 'pending',
      paymentId: paymentRow.id,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('create-intasend-checkout error:', msg);
    return json({ error: msg }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
