/**
 * The video host puts its signed-link expiry in the `t` query parameter.
 * Reject links that are already expired (or about to expire) before they reach
 * the player; proxy-signing an expired target only turns it into a later 503.
 */
export function isFreshSourceUrl(raw: string, minimumLifetimeSeconds = 90): boolean {
  try {
    const value = new URL(raw).searchParams.get("t");
    if (!value) return true;
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return false;
    const expiresAtMs = parsed > 10_000_000_000 ? parsed : parsed * 1000;
    return expiresAtMs > Date.now() + minimumLifetimeSeconds * 1000;
  } catch {
    return false;
  }
}

export function hasFreshStream(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  const stream = (data as { stream?: unknown }).stream;
  return Array.isArray(stream) && stream.some((item) => {
    if (!item || typeof item !== "object") return false;
    const url = (item as { url?: unknown }).url;
    return typeof url === "string" && isFreshSourceUrl(url);
  });
}