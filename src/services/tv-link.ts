import { supabase } from "@/integrations/supabase/client";

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/tv-link`;
const ANON = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

async function call<T>(body: Record<string, unknown>, authed = false): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: ANON,
  };
  let token = ANON;
  if (authed) {
    const { data } = await supabase.auth.getSession();
    token = data.session?.access_token || ANON;
  }
  headers.Authorization = `Bearer ${token}`;

  const res = await fetch(FN_URL, { method: "POST", headers, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error || "tv_link_failed");
  return json as T;
}

/** TV: request a fresh pairing code. */
export const createLinkCode = () =>
  call<{ code: string; expiresAt: string }>({ action: "create" });

/** Phone (signed in): approve a code shown on the TV. */
export const claimLinkCode = (code: string) =>
  call<{ ok: boolean }>({ action: "claim", code }, true);

/** TV: poll until the phone approves, then sign in with the one-time token. */
export const pollLinkCode = (code: string) =>
  call<{ status: "pending" | "linked" | "expired"; tokenHash?: string }>({
    action: "poll",
    code,
  });

export async function signInWithLinkToken(tokenHash: string) {
  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: "magiclink",
  });
  if (error) throw error;
}
