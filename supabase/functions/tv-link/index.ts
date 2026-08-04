// TV pairing (device-code) flow.
//   create : TV asks for a short pairing code
//   claim  : signed-in phone approves the code, we mint a one-time magic token
//   poll   : TV polls until the token is available, then verifies it locally
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeCode(len = 6) {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE, {
    auth: { persistSession: false },
  });

  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "");

    if (action === "create") {
      // Retry a couple of times on the (very unlikely) unique-code collision.
      for (let i = 0; i < 5; i++) {
        const code = makeCode();
        const { data, error } = await admin
          .from("tv_link_codes")
          .insert({ code })
          .select("code, expires_at")
          .single();
        if (!error && data) return json({ code: data.code, expiresAt: data.expires_at });
      }
      return json({ error: "could_not_create_code" }, 500);
    }

    if (action === "claim") {
      const code = String(body.code || "").trim().toUpperCase();
      if (!/^[A-Z0-9]{4,8}$/.test(code)) return json({ error: "invalid_code" }, 400);

      const authHeader = req.headers.get("Authorization") || "";
      const jwt = authHeader.replace("Bearer ", "");
      if (!jwt) return json({ error: "unauthorized" }, 401);

      const userClient = createClient(SUPABASE_URL, ANON, {
        global: { headers: { Authorization: `Bearer ${jwt}` } },
        auth: { persistSession: false },
      });
      const { data: userRes, error: userErr } = await userClient.auth.getUser();
      const user = userRes?.user;
      if (userErr || !user?.email) return json({ error: "unauthorized" }, 401);

      const { data: row } = await admin
        .from("tv_link_codes")
        .select("id, expires_at, consumed")
        .eq("code", code)
        .maybeSingle();

      if (!row) return json({ error: "code_not_found" }, 404);
      if (row.consumed) return json({ error: "code_already_used" }, 400);
      if (new Date(row.expires_at).getTime() < Date.now()) {
        return json({ error: "code_expired" }, 400);
      }

      const { data: link, error: linkErr } = await admin.auth.admin.generateLink({
        type: "magiclink",
        email: user.email,
      });
      const tokenHash = link?.properties?.hashed_token;
      if (linkErr || !tokenHash) return json({ error: "could_not_link" }, 500);

      await admin
        .from("tv_link_codes")
        .update({ user_id: user.id, token_hash: tokenHash })
        .eq("id", row.id);

      return json({ ok: true });
    }

    if (action === "poll") {
      const code = String(body.code || "").trim().toUpperCase();
      if (!/^[A-Z0-9]{4,8}$/.test(code)) return json({ error: "invalid_code" }, 400);

      const { data: row } = await admin
        .from("tv_link_codes")
        .select("id, token_hash, consumed, expires_at")
        .eq("code", code)
        .maybeSingle();

      if (!row) return json({ status: "expired" });
      if (new Date(row.expires_at).getTime() < Date.now()) return json({ status: "expired" });
      if (row.consumed || !row.token_hash) return json({ status: "pending" });

      await admin.from("tv_link_codes").update({ consumed: true }).eq("id", row.id);
      return json({ status: "linked", tokenHash: row.token_hash });
    }

    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "unexpected_error" }, 500);
  }
});
