import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

// Plan catalog (mirrors src/lib/pricing.ts — server is authoritative)
const PLANS: Record<string, { priceKes: number; durationDays: number; label: string }> = {
  premium_weekly: { priceKes: 35, durationDays: 7, label: 'iBlix Premium 1 Week' },
  premium_2weeks: { priceKes: 60, durationDays: 14, label: 'iBlix Premium 2 Weeks' },
  premium_monthly: { priceKes: 180, durationDays: 30, label: 'iBlix Premium Monthly' },
  premium_yearly: { priceKes: 499, durationDays: 150, label: 'iBlix Premium 5 Months' },
};

type PaystackMethod = 'mpesa' | 'card' | 'bank' | 'ussd' | 'qr' | 'bank_transfer' | 'mobile_money' | 'eft' | 'apple_pay';
interface CheckoutBody {
  planId: string;
  method: PaystackMethod;
  phone?: string;
  amountLocal?: number;
  currency?: string;
}
const METHOD_CHANNELS: Record<PaystackMethod, string[]> = {
  mpesa: ['mobile_money'],
  card: ['card'],
  bank: ['bank'],
  ussd: ['ussd'],
  qr: ['qr'],
  bank_transfer: ['bank_transfer'],
  mobile_money: ['mobile_money'],
  eft: ['eft'],
  apple_pay: ['apple_pay'],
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
    const userEmail = typeof claimData.claims.email === 'string'
      ? claimData.claims.email
      : `${userId}@users.iblix.app`;

    let body: CheckoutBody;
    try { body = await req.json(); } catch { return json({ error: 'Invalid JSON body' }, 400); }
    const plan = PLANS[body.planId];
    if (!plan) return json({ error: 'Unknown plan' }, 400);

    const secretKey = Deno.env.get('PAYSTACK_SECRET_KEY');
    if (!secretKey) {
      return json({ error: 'Payment is temporarily unavailable. Please try again later.', code: 'provider_not_configured' }, 503);
    }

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
        provider: 'paystack',
        status: 'pending',
        method: body.method,
      })
      .select('id')
      .single();
    if (insErr) throw insErr;

    const origin = req.headers.get('origin') ?? '';
    const callbackUrl = `${origin}/payment/success?paymentId=${paymentRow.id}`;

    // Paystack expects amount in the smallest unit (kobo/cents). KES uses cents.
    const amountMinor = Math.round(plan.priceKes * 100);

    const channels = METHOD_CHANNELS[body.method] ?? ['card'];

    const payload = {
      email: userEmail,
      amount: amountMinor,
      currency: 'KES',
      reference: paymentRow.id,
      callback_url: callbackUrl,
      channels,
      metadata: {
        user_id: userId,
        plan_id: body.planId,
        plan_label: plan.label,
        method: body.method,
        phone: body.phone ?? null,
      },
    };

    const providerRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const providerData = await providerRes.json().catch(() => ({}));

    if (!providerRes.ok || !providerData?.status) {
      await admin.from('subscription_payments')
        .update({ status: 'failed', metadata: { error: providerData } })
        .eq('id', paymentRow.id);
      const detail = providerData?.message ?? 'Checkout could not be started. Please try again in a moment.';
      return json({
        error: detail,
        code: providerRes.status === 401 ? 'provider_auth_failed' : 'provider_rejected',
        paymentId: paymentRow.id,
        status: providerRes.status,
      });
    }

    const authorizationUrl = providerData?.data?.authorization_url as string | undefined;
    const accessCode = providerData?.data?.access_code as string | undefined;
    const reference = providerData?.data?.reference as string | undefined;

    await admin.from('subscription_payments')
      .update({ provider_ref: reference ?? paymentRow.id, metadata: providerData?.data ?? providerData })
      .eq('id', paymentRow.id);

    if (!authorizationUrl) {
      await admin.from('subscription_payments')
        .update({ status: 'failed', metadata: { error: 'No authorization_url from Paystack', providerData } })
        .eq('id', paymentRow.id);
      return json({ error: 'Checkout could not be opened. Please try again shortly.', code: 'no_checkout_url' }, 502);
    }

    return json({
      providerRef: reference ?? paymentRow.id,
      redirectUrl: authorizationUrl,
      accessCode,
      status: 'pending',
      paymentId: paymentRow.id,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('create-paystack-checkout error:', msg);
    return json({ error: msg }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
