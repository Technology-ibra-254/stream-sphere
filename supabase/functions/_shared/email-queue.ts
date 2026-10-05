export async function dispatchEmailQueue(source: string, priorityOnly = false): Promise<boolean> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    console.error(`[${source}] Cannot dispatch email queue: server configuration is incomplete`);
    return false;
  }

  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/process-email-queue`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceRoleKey}`,
        apikey: anonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ priorityOnly }),
    });

    if (!response.ok) {
      const detail = (await response.text().catch(() => "")).slice(0, 300);
      console.error(`[${source}] Email queue dispatch returned ${response.status}`, detail);
    }
    return response.ok;
  } catch (error) {
    console.error(`[${source}] Email queue dispatch failed`, error);
    return false;
  }
}
