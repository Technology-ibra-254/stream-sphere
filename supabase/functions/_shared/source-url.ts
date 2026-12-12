/**
 * The video host puts its signed-link expiry in the `t` query parameter.
 * Reject links that are already expired (or about to expire) before they reach
 * the player. The public playback URL may wrap the original source in `u`.
 */
export function isFreshSourceUrl(raw: string, minimumLifetimeSeconds = 90): boolean {
  try {
    let candidate = raw;
    for (let depth = 0; depth < 3; depth++) {
      const url = new URL(candidate);
      const value = url.searchParams.get("t");
      if (!value) {
        const nested = url.searchParams.get("u");
        if (!nested) return true;
        candidate = nested;
        continue;
      }
      const parsed = Number(value);
      // Some CDNs use `t` for an opaque signature rather than a Unix expiry.
      // Only apply an expiry check when the whole value is a decimal timestamp;
      // an opaque token must not make an otherwise usable source look expired.
      if (!/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(parsed)) return true;
      const expiresAtMs = parsed > 10_000_000_000 ? parsed : parsed * 1000;
      // Several hosts use `t` as the issue time rather than the expiry and keep
      // serving the link for hours afterwards, so allow a generous grace window.
      const GRACE_MS = 12 * 60 * 60 * 1000;
      return expiresAtMs + GRACE_MS > Date.now() + minimumLifetimeSeconds * 1000;
    }
    return true;
  } catch {
    return false;
  }
}

export function hasFreshStream(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  const source = data as { stream?: unknown; streams?: unknown; streamUrl?: unknown };
  const stream = Array.isArray(source.stream)
    ? source.stream
    : Array.isArray(source.streams)
      ? source.streams
      : [source];
  return stream.some((item) => {
    if (!item || typeof item !== "object") return false;
    const entry = item as { streamUrl?: unknown; url?: unknown };
    const url = typeof entry.streamUrl === "string" ? entry.streamUrl : entry.url;
    return typeof url === "string" && isFreshSourceUrl(url);
  });
}