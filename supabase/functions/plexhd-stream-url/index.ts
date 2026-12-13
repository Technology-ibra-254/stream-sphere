// Authenticated endpoint that injects PLEXHD_API_KEY server-side and returns
// direct playback and download URLs.
//
// GET|POST /functions/v1/plexhd-stream-url
//   ?id=<SubjectId>&sea=<n>&eps=<n>
// Requires: Authorization: Bearer <supabase user JWT>
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { buildSignedProxyUrl } from "../_shared/plexhd-sign.ts";
import { resolveBase, upstreamBases, markPrimaryUnhealthy, upstreamJsonHeaders } from "../_shared/upstream.ts";
import { hasFreshStream } from "../_shared/source-url.ts";

const API_KEY = Deno.env.get("PLEXHD_API_KEY") ?? "";


const STREAM_TTL = 60 * 30; // 30 min
const UPSTREAM_TIMEOUT_MS = 8_000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const logFailure = (step: string, details: Record<string, string | number | boolean | undefined> = {}) => {
  console.error(JSON.stringify({ function: "plexhd-stream-url", step, ...details }));
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  let step = "configuration";
  try {
    if (!API_KEY) {
      logFailure("missing_plexhd_api_key", { plexhdApiKeyConfigured: false });
      return json({ error: "PlexHD not configured" }, 500);
    }

    // --- Auth: only signed-in users may mint playable URLs ---
    step = "authorization";
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);
    const token = authHeader.slice(7);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !supabaseAnonKey) {
      logFailure("missing_supabase_configuration", {
        supabaseUrlConfigured: !!supabaseUrl,
        supabaseAnonKeyConfigured: !!supabaseAnonKey,
      });
      return json({ error: "Authentication service is not configured" }, 500);
    }

    const supabase = createClient(
      supabaseUrl,
      supabaseAnonKey,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: claimsData, error: claimsErr } = await supabase.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims?.sub) return json({ error: "Unauthorized" }, 401);

    // --- Input ---
    step = "request_validation";
    const url = new URL(req.url);
    let id = url.searchParams.get("id") ?? "";
    let sea = url.searchParams.get("sea") ?? "0";
    let eps = url.searchParams.get("eps") ?? "0";
    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      id = String(body.id ?? id);
      sea = String(body.sea ?? sea);
      eps = String(body.eps ?? eps);
    }
    if (!id || id.length > 200) {
      return json({ error: "id is required" }, 400);
    }
    if (!/^\d{1,4}$/.test(sea) || !/^\d{1,5}$/.test(eps)) {
      return json({ error: "sea and eps must be numbers" }, 400);
    }

    // --- Upstream call with the server-only API key (VPS first, Railway fallback) ---
    step = "upstream_selection";
    const { primary, fallback } = upstreamBases();
    const preferred = await resolveBase(API_KEY);
    const bases = [
      { url: preferred, name: preferred === primary && !!primary ? "primary" : "fallback" },
      ...[
        ...(primary && primary !== preferred ? [{ url: primary, name: "primary" }] : []),
        ...(fallback && fallback !== preferred ? [{ url: fallback, name: "fallback" }] : []),
      ],
    ];

    const fetchSource = async (base: string, name: string, round: number) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
      const startedAt = Date.now();
      try {
        const target = new URL(base + "/api/stream/vid-source");
        target.searchParams.set("id", id);
        target.searchParams.set("sea", sea);
        target.searchParams.set("eps", eps);
        const resp = await fetch(target.toString(), {
          headers: upstreamJsonHeaders(API_KEY, true),
          signal: controller.signal,
        });
        if (resp.status === 429) {
          logFailure("upstream_rate_limited", {
            upstream: name,
            round,
            status: resp.status,
            durationMs: Date.now() - startedAt,
          });
          return { ok: false, rateLimited: true } as const;
        }
        if (!resp.ok) {
          logFailure("upstream_http_error", {
            upstream: name,
            round,
            status: resp.status,
            durationMs: Date.now() - startedAt,
          });
          return { ok: false, rateLimited: false } as const;
        }

        const text = await resp.text();
        let data: unknown;
        try {
          data = JSON.parse(text);
        } catch {
          logFailure("upstream_invalid_json", {
            upstream: name,
            round,
            status: resp.status,
            durationMs: Date.now() - startedAt,
          });
          return { ok: false, rateLimited: false } as const;
        }

        if (/"error"\s*:\s*true/.test(text)) {
          logFailure("upstream_error_payload", {
            upstream: name,
            round,
            status: resp.status,
            durationMs: Date.now() - startedAt,
          });
          return { ok: false, rateLimited: false } as const;
        }
        if (!hasFreshStream(data) || !data || typeof data !== "object" || Array.isArray(data)) {
          logFailure("upstream_no_fresh_stream", {
            upstream: name,
            round,
            status: resp.status,
            durationMs: Date.now() - startedAt,
          });
          return { ok: false, rateLimited: false } as const;
        }

        return { ok: true, data: data as Record<string, unknown> } as const;
      } catch (error) {
        logFailure(error instanceof DOMException && error.name === "AbortError"
          ? "upstream_timeout"
          : "upstream_network_error", {
          upstream: name,
          round,
          durationMs: Date.now() - startedAt,
        });
        return { ok: false, rateLimited: false } as const;
      } finally {
        clearTimeout(timer);
      }
    };

    // Mirrors intermittently fail with "Mirror Fetch Error" — retry across bases.
    let data: Record<string, unknown> | null = null;
    let sawRateLimit = false;
    step = "upstream_lookup";
    outer: for (let i = 0; i < 3 && !data; i++) {
      for (const base of bases) {
        const r = await fetchSource(base.url, base.name, i + 1);
        if (r.ok) {
          data = r.data;
          break outer;
        }
        // A rate limit belongs to this backend's egress IP, not necessarily to
        // every backend. Continue through all configured bases before failing.
        if (r.rateLimited) sawRateLimit = true;
        if (base.url === primary) markPrimaryUnhealthy();
      }
      await new Promise((res) => setTimeout(res, 400 * (i + 1)));
    }
    if (!data) {
      logFailure("upstream_retries_exhausted", {
        rounds: 3,
        upstreams: bases.map((base) => base.name).join(","),
        rateLimited: sawRateLimit,
      });
      return json(
        sawRateLimit
          ? { error: "source_busy", message: "This source is busy. Please try again shortly." }
          : { error: "source_unavailable", message: "iBlix source currently unavailable. Try again shortly." },
        503,
      );
    }

    // Keep playback and download URLs exactly as supplied by the backend.
    step = "signing_captions";
    const captionSources = Array.isArray(data.caption)
      ? data.caption.filter((caption): caption is Record<string, unknown> & { url: string } =>
          !!caption && typeof caption === "object" && "url" in caption &&
          typeof caption.url === "string" && caption.url.length > 0)
      : [];
    if (captionSources.length > 0 && !Deno.env.get("PLEXHD_URL_SIGNING_KEY")) {
      logFailure("missing_caption_signing_key", { signingKeyConfigured: false });
      return json({ error: "Subtitle URL signing is not configured" }, 500);
    }
    const origin = url.origin.replace(/^http:/, "https:");
    const proxyBase = `${origin}/functions/v1/plexhd-proxy`;

    const caption = captionSources.length > 0
      ? await Promise.all(
          captionSources.map(async (c) => ({
            ...c,
            url: await buildSignedProxyUrl(proxyBase, "subtitle", c.url, STREAM_TTL),
          })),
        )
      : [];

    return json({ ...data, caption });
  } catch (err) {
    logFailure("handler_exception", {
      step,
      errorName: err instanceof Error ? err.name : "UnknownError",
    });
    return json({ error: "Unable to resolve video source" }, 500);
  }
});
