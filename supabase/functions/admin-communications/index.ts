import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { dispatchEmailQueue } from "../_shared/email-queue.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ADMIN_EMAIL = "iblix.app@gmail.com";
const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID")?.trim() ?? "";
const ONESIGNAL_REST_API_KEY = Deno.env.get("ONESIGNAL_REST_API_KEY")?.trim() ?? "";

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

  let verifiedAdmin = false;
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
    verifiedAdmin = true;

    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "");

    if (action === "dispatch-premium-emails") {
      const dispatched = await dispatchEmailQueue("admin-communications", true);
      return json({ dispatched });
    }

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

      return json({ users });
    }

    if (action === "send-broadcast-notification") {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const message = typeof body.message === "string" ? body.message.trim() : "";
      if (!title || title.length > 120 || !message || message.length > 2000) {
        return json({ error: "invalid_message" }, 400);
      }

      const { data: notice, error: insertError } = await service
        .from("app_notifications")
        .insert({ title, body: message, created_by: caller.id })
        .select("id")
        .single();
      if (insertError) throw insertError;

      const push = {
        configured: !!ONESIGNAL_APP_ID && !!ONESIGNAL_REST_API_KEY,
        targetedUsers: 0,
        recipients: 0,
        messagesCreated: 0,
        error: null as string | null,
      };

      if (!push.configured) {
        push.error = "OneSignal is not configured on the server.";
        return json({ notificationId: notice.id, push });
      }

      try {
        const externalIds: string[] = [];
        for (let page = 1; ; page++) {
          const { data, error } = await service.auth.admin.listUsers({ page, perPage: 500 });
          if (error) throw error;
          externalIds.push(...(data.users ?? []).map((recipient) => recipient.id));
          if ((data.users?.length ?? 0) < 500) break;
        }

        push.targetedUsers = externalIds.length;
        for (let offset = 0; offset < externalIds.length; offset += 20_000) {
          const response = await fetch("https://api.onesignal.com/notifications", {
            method: "POST",
            headers: {
              Authorization: `Key ${ONESIGNAL_REST_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              app_id: ONESIGNAL_APP_ID,
              target_channel: "push",
              include_aliases: { external_id: externalIds.slice(offset, offset + 20_000) },
              headings: { en: title },
              contents: { en: message },
              url: "https://www.iblix.app/notifications",
              data: { path: "/notifications", notificationId: notice.id },
            }),
          });
          const result = await response.json().catch(() => ({})) as { id?: string; recipients?: number; errors?: unknown };
          if (!response.ok) {
            const detail = typeof result.errors === "string" ? result.errors : JSON.stringify(result.errors ?? "send_failed");
            throw new Error(`OneSignal returned ${response.status}: ${detail.slice(0, 300)}`);
          }
          if (result.id) push.messagesCreated++;
          push.recipients += result.recipients ?? 0;
        }
      } catch (error) {
        push.error = error instanceof Error ? error.message.slice(0, 500) : "OneSignal push delivery failed.";
      }

      return json({ notificationId: notice.id, push });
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
    const fields = ["name", "message", "status", "code", "details", "hint"] as const;
    const record = error && typeof error === "object" ? error as Record<string, unknown> : null;
    const detail = error instanceof Error
      ? error.message
      : record
        ? JSON.stringify(Object.fromEntries(fields.filter((key) => record[key] !== undefined).map((key) => [key, record[key]])))
        : String(error);
    return json({
      error: "request_failed",
      ...(verifiedAdmin ? { detail: detail.slice(0, 500) } : {}),
    }, 500);
  }
});