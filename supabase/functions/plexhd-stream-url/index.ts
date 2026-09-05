// Authenticated endpoint that injects PLEXHD_API_KEY server-side and returns
// temporary (signed, expiring) stream / download / subtitle URLs.
//
// GET|POST /functions/v1/plexhd-stream-url
//   ?detailPath=<path>&sea=<n>&eps=<n>
// Requires: Authorization: Bearer <supabase user JWT>
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { buildSignedProxyUrl } from "../_shared/plexhd-sign.ts";
import { resolveBase, upstreamBases, markPrimaryUnhealthy } from "../_shared/upstream.ts";
import { hasFreshStream, isFreshSourceUrl } from "../_shared/source-url.ts";

const API_KEY = Deno.env.get("PLEXHD_API_KEY") ?? "";


// Short-lived by design: playback URLs are re-minted on demand.
const STREAM_TTL = 60 * 30; // 30 min
const DOWNLOAD_TTL = 60 * 60 * 6; // 6h — long downloads must not expire mid-flight

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    if (!API_KEY) return json({ error: "PlexHD not configured" }, 500);

    // --- Auth: only signed-in users may mint playable URLs ---
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);
    const token = authHeader.slice(7);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: claimsData, error: claimsErr } = await supabase.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims?.sub) return json({ error: "Unauthorized" }, 401);

    // --- Input ---
    const url = new URL(req.url);
    let detailPath = url.searchParams.get("detailPath") ?? "";
    let sea = url.searchParams.get("sea") ?? "0";
    let eps = url.searchParams.get("eps") ?? "0";
    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      detailPath = String(body.detailPath ?? detailPath);
      sea = String(body.sea ?? sea);
      eps = String(body.eps ?? eps);
    }
    if (!detailPath || detailPath.length > 500) {
      return json({ error: "detailPath is required" }, 400);
    }
    if (!/^\d{1,4}$/.test(sea) || !/^\d{1,5}$/.test(eps)) {
      return json({ error: "sea and eps must be numbers" }, 400);
    }

    // --- Upstream call with the server-only API key (VPS first, Railway fallback) ---
    const { primary, fallback } = upstreamBases();
    const preferred = await resolveBase(API_KEY);
    const bases = [preferred, ...[primary, fallback].filter((b) => b && b !== preferred)];

    const fetchSource = async (base: string) => {
      const target = new URL(base + "/api/stream/vid-source");
      target.searchParams.set("detailPath", detailPath);
      target.searchParams.set("sea", sea);
      target.searchParams.set("eps", eps);
      target.searchParams.set("_", String(Date.now()));
      const resp = await fetch(target.toString(), {
        headers: { "X-AUTH-KEY": API_KEY, "Cache-Control": "no-cache", Pragma: "no-cache" },
      });
      if (resp.status === 429) return { rateLimited: true } as const;
      if (!resp.ok) return null;
      const text = await resp.text();
      if (/"error"\s*:\s*true/.test(text)) return null;
      try {
        return { data: JSON.parse(text) } as const;
      } catch {
        return null;
      }
    };

    // Mirrors intermittently fail with "Mirror Fetch Error" — retry across bases.
    let data: Record<string, unknown> | null = null;
    let sawRateLimit = false;
    outer: for (let i = 0; i < 3 && !data; i++) {
      for (const b of bases) {
        const r = await fetchSource(b).catch(() => null);
        // A rate limit belongs to this backend's egress IP, not necessarily to
        // every backend. Continue through all configured bases before failing.
        if (r && "rateLimited" in r) {
          sawRateLimit = true;
          if (b === primary) markPrimaryUnhealthy();
          continue;
        }
       if (r && "data" in r && hasFreshStream(r.data)) { data = r.data; break outer; }
        if (b === primary) markPrimaryUnhealthy();
      }
      await new Promise((res) => setTimeout(res, 400 * (i + 1)));
    }
    if (!data) {
      return json(
        sawRateLimit
          ? { error: "source_busy", message: "This source is busy. Please try again shortly." }
          : { error: "source_unavailable", message: "iBlix source currently unavailable. Try again shortly." },
        503,
      );
    }

    // --- Mint temporary signed URLs pointing at the proxy ---
    const origin = url.origin.replace(/^http:/, "https:");
    const proxyBase = `${origin}/functions/v1/plexhd-proxy`;

    const stream = Array.isArray(data.stream)
      ? await Promise.all(
          data.stream.filter((s: { url?: unknown }) =>
            typeof s?.url === "string" && isFreshSourceUrl(s.url)
          ).map(async (s: { url: string; quality: number }) => ({
            ...s,
            // Raw upstream URL: the player tries this first so playback uses the
            // viewer's own IP (upstream throttles our shared edge IPs with 429).
            directUrl: s.url,
            url: await buildSignedProxyUrl(proxyBase, "stream", s.url, STREAM_TTL),
            downloadUrl: await buildSignedProxyUrl(
              proxyBase,
              "download",
              s.url,
              DOWNLOAD_TTL,
              `stream_${s.quality}p.mp4`,
            ),
          })),
        )
      : [];


    const caption = Array.isArray(data.caption)
      ? await Promise.all(
          data.caption.map(async (c: { url: string }) => ({
            ...c,
            url: await buildSignedProxyUrl(proxyBase, "subtitle", c.url, STREAM_TTL),
          })),
        )
      : [];

    return json({
      stream,
      caption,
      expiresAt: new Date(Date.now() + STREAM_TTL * 1000).toISOString(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return json({ error: msg }, 500);
  }
});
