import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return json({ error: "auth_required" }, 401);

  try {
    const service = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
    const callerClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `****** } },
      auth: { persistSession: false },
    });
    const { data: callerData, error: callerError } = await callerClient.auth.getUser();
    const user = callerData.user;
    if (callerError || !user) return json({ error: "auth_required" }, 401);

    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "");

    if (action === "account") {
      const { data, error } = await service.rpc("get_coin_account", { _user_id: user.id });
      if (error) throw error;
      const account = data?.[0];
      if (!account) throw new Error("coin_account_not_found");
      return json({
        balance: account.balance,
        passExpiresAt: account.pass_expires_at,
        inviteCode: account.invite_code,
        rewardedReferrals: account.rewarded_referrals,
      });
    }

    if (action === "claim-referral") {
      const inviteCode = String(body.inviteCode ?? "");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(inviteCode)) {
        return json({ error: "invalid_invite_code" }, 400);
      }
      const { data, error } = await service.rpc("claim_user_referral", {
        _referred_user_id: user.id,
        _invite_code: inviteCode,
      });
      if (error) throw error;
      return json({ accepted: data === true });
    }

    if (action === "redeem") {
      const requestId = String(body.requestId ?? "");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
        return json({ error: "invalid_redemption_request" }, 400);
      }
      const { data, error } = await service.rpc("redeem_coin_pass", {
        _user_id: user.id,
        _request_id: requestId,
      });
      if (error) throw error;
      const result = data?.[0];
      if (!result) throw new Error("redemption_not_recorded");
      return json({
        redeemed: result.redeemed,
        balance: result.balance,
        passExpiresAt: result.pass_expires_at,
      });
    }

    return json({ error: "unknown_action" }, 400);
  } catch (error) {
    console.error("coin-rewards request failed", error);
    return json({ error: "coin_rewards_unavailable" }, 500);
  }
});
