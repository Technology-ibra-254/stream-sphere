// Shared HMAC signing for temporary PlexHD stream/download/subtitle URLs.
// The upstream API key/token never leave the server; the browser only ever
// receives a short-lived, signed proxy URL.

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function key(): Promise<CryptoKey> {
  const secret = Deno.env.get("PLEXHD_URL_SIGNING_KEY") ?? "";
  if (!secret) throw new Error("PLEXHD_URL_SIGNING_KEY not configured");
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

/** Canonical payload signed for a proxied asset. */
function payload(action: string, target: string, exp: number, filename = "") {
  return `${action}\n${target}\n${exp}\n${filename}`;
}

export async function signUrl(
  action: string,
  target: string,
  exp: number,
  filename = "",
): Promise<string> {
  const sig = await crypto.subtle.sign(
    "HMAC",
    await key(),
    enc.encode(payload(action, target, exp, filename)),
  );
  return b64url(new Uint8Array(sig));
}

export async function verifyUrl(
  action: string,
  target: string,
  exp: number | string | null,
  sig: string | null,
  filename = "",
): Promise<boolean> {
  if (!sig || !exp) return false;
  const expNum = Number(exp);
  if (!Number.isFinite(expNum) || expNum * 1000 < Date.now()) return false;
  const expected = await signUrl(action, target, expNum, filename);
  if (expected.length !== sig.length) return false;
  // Constant-time compare.
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

/** Build a fully-signed proxy URL for the given upstream asset. */
export async function buildSignedProxyUrl(
  base: string,
  action: "stream" | "download" | "subtitle" | "subtitle-download",
  target: string,
  ttlSeconds: number,
  filename?: string,
): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = await signUrl(action, target, exp, filename ?? "");
  const q = new URLSearchParams({ action, url: target, exp: String(exp), sig });
  if (filename) q.set("filename", filename);
  return `${base}?${q.toString()}`;
}
