import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ADMIN_EMAIL = "iblix.app@gmail.com";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}[char]!));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return json({ error: "unauthorized" }, 401);

  try {
    const service = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
    const callerClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false },
    });
    const { data: callerData, error: callerError } = await callerClient.auth.getUser();
    const caller = callerData.user;
    if (callerError || caller?.email?.trim().toLowerCase() !== ADMIN_EMAIL) {
      return json({ error: "forbidden" }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "");

    if (action === "list-users") {
      const users: { id: string; email: string; created_at: string; name: string | null }[] = [];
      for (let page = 1; page <= 100; page++) {
        const { data, error } = await service.auth.admin.listUsers({ page, perPage: 500 });
        if (error) throw error;
        const batch = (data.users ?? [])
          .filter((item): item is typeof item & { email: string } => !!item.email)
          .map((item) => ({
            id: item.id,
            email: item.email,
            created_at: item.created_at,
            name: typeof item.user_metadata?.full_name === "string"
              ? item.user_metadata.full_name
              : typeof item.user_metadata?.name === "string"
                ? item.user_metadata.name
                : null,
          }));
        users.push(...batch);
        if ((data.users?.length ?? 0) < 500) break;
      }

      const profiles: { id: string; display_name: string | null; subscription_type: string; subscription_active: boolean; subscription_started_at: string | null; subscription_expiry: string | null; created_at: string }[] = [];
      for (let offset = 0; offset < users.length; offset += 500) {
        const batch = users.slice(offset, offset + 500);
        const { data, error } = await service
          .from("profiles")
          .select("id, display_name, subscription_type, subscription_active, subscription_started_at, subscription_expiry, created_at")
          .in("id", batch.map((item) => item.id));
        if (error) throw error;
        profiles.push(...(data ?? []));
      }
      const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
      return json({
        users: users.map((item) => ({
          subscription_type: profileById.get(item.id)?.subscription_type ?? "free",
          subscription_active: profileById.get(item.id)?.subscription_active ?? false,
          subscription_started_at: profileById.get(item.id)?.subscription_started_at ?? null,
          subscription_expiry: profileById.get(item.id)?.subscription_expiry ?? null,
          id: item.id,
          email: item.email,
          created_at: profileById.get(item.id)?.created_at ?? item.created_at,
          display_name: profileById.get(item.id)?.display_name ?? item.name,
        })),
      });
    }

    if (action === "send-broadcast-email") {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const message = typeof body.message === "string" ? body.message.trim() : "";
      if (!title || title.length > 120 || !message || message.length > 2000) {
        return json({ error: "invalid_message" }, 400);
      }

      let queued = 0;
      const failures: string[] = [];
      for (let page = 1; page <= 100; page++) {
        const { data, error } = await service.auth.admin.listUsers({ page, perPage: 500 });
        if (error) throw error;
        for (const recipient of data.users ?? []) {
          if (!recipient.email) continue;
          const messageId = crypto.randomUUID();
          const safeTitle = escapeHtml(title);
          const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br>");
          const { error: queueError } = await service.rpc("enqueue_email", {
            queue_name: "transactional_emails",
            payload: {
              message_id: messageId,
              to: recipient.email,
              from: "iBlix Movie Streams <noreply@iblix.app>",
              sender_domain: "notify.iblix.app",
              subject: title,
              html: `<main style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#171717"><h1 style="font-size:22px">${safeTitle}</h1><p style="font-size:16px;line-height:1.6">${safeMessage}</p><p style="font-size:12px;color:#666">iBlix Movie Streams</p></main>`,
              text: `${title}\n\n${message}\n\niBlix Movie Streams`,
              purpose: "transactional",
              label: "admin_broadcast",
              idempotency_key: messageId,
              queued_at: new Date().toISOString(),
            },
          });
          if (queueError) failures.push(recipient.email);
          else queued++;
        }
        if ((data.users?.length ?? 0) < 500) break;
      }
      return json({ queued, failed: failures.length, failedRecipients: failures.slice(0, 20) });
    }

    return json({ error: "unknown_action" }, 400);
  } catch (error) {
    console.error("admin-communications failed", error);
    return json({ error: "request_failed" }, 500);
  }
});