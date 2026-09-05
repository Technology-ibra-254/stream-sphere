/**
 * Upstream backend resolver with silent failover.
 *
 * Priority order:
 *   1. PLEXHD_PRIMARY_BASE_URL  — the (future) dedicated VPS backend.
 *   2. PLEXHD_BASE_URL          — the Railway frontend service (fallback).
 *
 * The primary is health-checked with a short timeout. The verdict is cached in
 * memory so we never pay the probe cost per request, and the primary is
 * automatically re-probed after a cool-down so the app flips back to the VPS on
 * its own as soon as it recovers. Migrating to the VPS later is a pure config
 * change: set PLEXHD_PRIMARY_BASE_URL and nothing else needs to move.
 */

const PRIMARY = (Deno.env.get("PLEXHD_PRIMARY_BASE_URL") ?? "").replace(/\/+$/, "");
const FALLBACK = (Deno.env.get("PLEXHD_BASE_URL") ?? "https://plexhd-server.pages.dev").replace(/\/+$/, "");

/** Path used for the liveness probe on the primary backend. */
const HEALTH_PATH = Deno.env.get("PLEXHD_HEALTH_PATH") ?? "/api/stream/home";
/** How long a probe may take before the primary is considered unreachable. */
const PROBE_TIMEOUT_MS = Number(Deno.env.get("PLEXHD_PROBE_TIMEOUT_MS") ?? 1800);
/** Cache a healthy verdict this long before re-probing. */
const HEALTHY_TTL_MS = 60_000;
/** Cache an unhealthy verdict this long before retrying the primary. */
const UNHEALTHY_TTL_MS = 30_000;

/** Headers expected by the streaming gateway for server-to-server requests. */
export const upstreamJsonHeaders = (apiKey: string, noCache = false): HeadersInit => ({
  "X-AUTH-KEY": apiKey,
  "Accept": "application/json",
  "User-Agent": "iBlix/1.0 (stream resolver)",
  ...(noCache ? { "Cache-Control": "no-cache", "Pragma": "no-cache" } : {}),
});

let cachedHealthy: boolean | null = null;
let cachedUntil = 0;
let inflight: Promise<boolean> | null = null;

async function probePrimary(apiKey: string): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const res = await fetch(PRIMARY + HEALTH_PATH, {
      headers: upstreamJsonHeaders(apiKey),
      signal: controller.signal,
    });
    // Any non-5xx answer proves the backend is alive and routing.
    return res.status < 500;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Resolve the base URL to use for this request. Never throws. */
export async function resolveBase(apiKey: string): Promise<string> {
  if (!PRIMARY) return FALLBACK;

  const now = Date.now();
  if (cachedHealthy !== null && now < cachedUntil) {
    return cachedHealthy ? PRIMARY : FALLBACK;
  }

  if (!inflight) {
    inflight = probePrimary(apiKey).then((ok) => {
      cachedHealthy = ok;
      cachedUntil = Date.now() + (ok ? HEALTHY_TTL_MS : UNHEALTHY_TTL_MS);
      inflight = null;
      return ok;
    });
  }

  const healthy = await inflight;
  return healthy ? PRIMARY : FALLBACK;
}

/** Force the next request to re-evaluate the primary (call after a failure). */
export function markPrimaryUnhealthy() {
  cachedHealthy = false;
  cachedUntil = Date.now() + UNHEALTHY_TTL_MS;
}

export const upstreamBases = () => ({ primary: PRIMARY, fallback: FALLBACK });
