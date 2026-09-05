// PlexHD proxy edge function. Keeps X-AUTH-KEY and proxy token server-side.
// Client hits: /functions/v1/plexhd-proxy?action=<action>&...
//
// Upstream selection is handled by `_shared/upstream.ts`: the primary VPS
// backend is always attempted first and Railway is only used when the primary
// is confirmed unreachable. The switch is silent to the client.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { buildSignedProxyUrl, verifyUrl } from "../_shared/plexhd-sign.ts";
import { markPrimaryUnhealthy, resolveBase, upstreamBases } from "../_shared/upstream.ts";
import { hasFreshStream, isFreshSourceUrl } from "../_shared/source-url.ts";

const API_KEY = Deno.env.get("PLEXHD_API_KEY") ?? "";
const TOKEN = Deno.env.get("PLEXHD_TOKEN") ?? "";

const STREAM_TTL = 60 * 30;
const DOWNLOAD_TTL = 60 * 60 * 6;


const JSON_ACTIONS: Record<string, string> = {
  "movie-details": "/api/stream/movie-details",
  "ranking-list": "/api/stream/ranking-list",
  "trending": "/api/stream/trending",
  "home": "/api/stream/home",
  "search": "/api/stream/search",
  "filter": "/api/stream/filter",
  "vid-source": "/api/stream/vid-source",
};

const PROXY_ACTIONS: Record<string, string> = {
  "stream": "/api/stream/streaming-proxy",
  "download": "/api/stream/download-proxy",
  "subtitle": "/api/stream/subtitle-stream-proxy",
  "subtitle-download": "/api/stream/subtitle-download",
};

function buildUrl(base: string, path: string, params: URLSearchParams, extra: Record<string, string> = {}) {
  const u = new URL(base + path);
  for (const [k, v] of params.entries()) {
    if (k === "action" || k === "exp" || k === "sig") continue;
    u.searchParams.set(k, v);
  }
  for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
  return u.toString();
}


Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    if (!API_KEY || !TOKEN) {
      return new Response(JSON.stringify({ error: "PlexHD not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const url = new URL(req.url);
    const action = url.searchParams.get("action") ?? "";
    const base = await resolveBase(API_KEY);
    const { primary, fallback } = upstreamBases();

    // --- JSON endpoints (X-AUTH-KEY) ---
    if (JSON_ACTIONS[action]) {
      const jsonFetch = async (b: string) => {
        const targetUrl = new URL(buildUrl(b, JSON_ACTIONS[action], url.searchParams));
        if (action === "vid-source") targetUrl.searchParams.set("_", String(Date.now()));
        return await fetch(targetUrl.toString(), {
          headers: {
            "X-AUTH-KEY": API_KEY,
            ...(action === "vid-source" ? { "Cache-Control": "no-cache", "Pragma": "no-cache" } : {}),
          },
        });
      };

      // The upstream mirrors are flaky and intermittently answer with a 500
      // "Mirror Fetch Error". Retry across both bases before giving up.
      const attempt = async (b: string): Promise<{ resp: Response; text: string } | null> => {
        try {
          const resp = await jsonFetch(b);
          const text = await resp.text();
          if (resp.status >= 500) return null;
          // Some mirrors answer 200 with an error envelope.
           if (/"error"\s*:\s*true/.test(text)) return null;
           if (action === "vid-source") {
             try {
               if (!hasFreshStream(JSON.parse(text))) return null;
             } catch {
               return null;
             }
           }
          return { resp, text };
        } catch {
          return null;
        }
      };

      const order = base === primary && primary ? [primary, fallback] : [fallback];
      let ok: { resp: Response; text: string } | null = null;
      outer: for (let round = 0; round < 3 && !ok; round++) {
        for (const b of order) {
          ok = await attempt(b);
          if (ok) break outer;
          if (b === primary) markPrimaryUnhealthy();
        }
        await new Promise((r) => setTimeout(r, 400 * (round + 1)));
      }

      if (!ok) {
        return new Response(
          JSON.stringify({ error: "source_unavailable", message: "iBlix source currently unavailable. Try again shortly." }),
          { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      const resp = ok.resp;
      const text = ok.text;

      let body = text;
      // For vid-source we rewrite stream/caption URLs so token stays hidden.
      if (action === "vid-source" && resp.ok) {
        try {
          const json = JSON.parse(text);
          // Edge functions are always served over https AND under /functions/v1/.
          // Inside the runtime url.pathname is `/plexhd-proxy` (no `/functions/v1/`),
          // so rewriting from that would 404. Force the public path.
          const origin = url.origin.replace(/^http:/, "https:");
          const selfBase = `${origin}/functions/v1/plexhd-proxy`;
          if (Array.isArray(json.stream)) {
             json.stream = await Promise.all(
               json.stream.filter((s: { url?: unknown }) =>
                 typeof s?.url === "string" && isFreshSourceUrl(s.url)
               ).map(async (s: { url: string; quality: number }) => ({
                ...s,
                directUrl: s.url,
                url: await buildSignedProxyUrl(selfBase, "stream", s.url, STREAM_TTL),
                downloadUrl: await buildSignedProxyUrl(
                  selfBase,
                  "download",
                  s.url,
                  DOWNLOAD_TTL,
                  `stream_${s.quality}p.mp4`,
                ),
              })),
            );
          }

          if (Array.isArray(json.caption)) {
            json.caption = await Promise.all(
              json.caption.map(async (c: { url: string }) => ({
                ...c,
                url: await buildSignedProxyUrl(selfBase, "subtitle", c.url, STREAM_TTL),

              })),
            );
          }

          body = JSON.stringify(json);
        } catch {
          // fall back to raw text
        }
      }
      return new Response(body, {
        status: resp.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // --- Proxy endpoints (token query param, stream binary body) ---
    if (PROXY_ACTIONS[action]) {
      const streamUrl = url.searchParams.get("url");
      if (!streamUrl) {
        return new Response(JSON.stringify({ error: "Missing url" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const filename = url.searchParams.get("filename");

      // Only serve assets whose signed, unexpired URL we minted ourselves.
      const valid = await verifyUrl(
        action,
        streamUrl,
        url.searchParams.get("exp"),
        url.searchParams.get("sig"),
        filename ?? "",
      );
      if (!valid) {
        return new Response(
          JSON.stringify({ error: "invalid_or_expired_url" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }

      // The wrapper signature can be valid while the embedded host signature
      // has already expired. Do not send that dead URL through the backend (it
      // becomes a 503 and wastes egress); tell the client to mint a fresh URL.
      if ((action === "stream" || action === "download") && !isFreshSourceUrl(streamUrl, 5)) {
        return new Response(
          JSON.stringify({ error: "source_url_expired", message: "Refresh the playback link and try again." }),
          { status: 410, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }

      // Binary traffic goes through the resolved backend's dedicated proxy
      // routes (VPS first, Railway as the silent fallback). Fetching a mirror
      // URL directly from this function can hang before the first byte when the
      // mirror rejects datacenter traffic; the backend owns the upstream token,
      // redirects, and byte-range handling for these assets.
      const extra: Record<string, string> = { token: TOKEN };
      if (filename) extra.filename = filename;
      const targetFor = (b: string) => buildUrl(b, PROXY_ACTIONS[action], url.searchParams, extra);
      let target = targetFor(base);


      const forwardHeaders: HeadersInit = {};
      const range = req.headers.get("range");
      if (range) {
        // Chromium commonly asks for `bytes=0-`. Some upstream proxies expand
        // that to the entire multi-GB file, which exceeds the edge runtime's
        // streaming connection lifetime. Convert open-ended requests into
        // small byte windows; the media element will request the next window.
        const openEnded = range.match(/^bytes=(\d+)-$/i);
        if (openEnded) {
          const start = Number(openEnded[1]);
          const chunkSize = 4 * 1024 * 1024;
          (forwardHeaders as Record<string, string>)["Range"] = `bytes=${start}-${start + chunkSize - 1}`;
        } else {
          (forwardHeaders as Record<string, string>)["Range"] = range;
        }
      }

      const binFetch = (t: string, extraHeaders: Record<string, string> = {}) =>
        fetch(t, {
          headers: {
            ...forwardHeaders,
            ...(action === "stream" || action === "download"
              ? {
                  "User-Agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
                  "Accept": "video/mp4,video/*;q=0.9,*/*;q=0.8",
                }
              : {}),
            ...extraHeaders,
          },
        });

      // Last-resort: hit the mirror directly with browser-like headers when the
      // backend proxy route itself is failing (it commonly answers 502 when the
      // mirror rate-limits it).
      const directFetch = () =>
        binFetch(streamUrl, {
          "Referer": "https://www.aoneroom.com/",
          "Origin": "https://www.aoneroom.com",
        });

      const isRateLimited = async (r: Response) => {
        if (r.status === 429) return true;
        if (r.status < 500) return false;
        const ct = r.headers.get("content-type") ?? "";
        if (!ct.includes("json") && !ct.includes("text")) return false;
        const text = await r.clone().text().catch(() => "");
        return /too many requests/i.test(text);
      };

      // Retry a few times on transient 429/5xx from the mirror.
      let resp: Response | null = null;
      let usingPrimary = base === primary;
      let triedFallback = base === fallback;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          resp = await binFetch(target);
        } catch (e) {
          if (usingPrimary) {
            markPrimaryUnhealthy();
            usingPrimary = false;
            target = targetFor(fallback);
            continue;
          }
          resp = null;
          if (attempt === 2) break;
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
          continue;
        }
        // A busy/erroring primary must not be retried repeatedly from the same
        // server IP. Move to the fallback, which has a separate egress path.
        if (usingPrimary && (resp.status === 429 || resp.status >= 500)) {
          markPrimaryUnhealthy();
          usingPrimary = false;
          triedFallback = true;
          target = targetFor(fallback);
          continue;
        }
        // resolveBase may already have selected the fallback. If that endpoint
        // is throttled and a distinct primary exists, give the primary one try.
        if (resp.status === 429 && !triedFallback && fallback) {
          usingPrimary = false;
          triedFallback = true;
          target = targetFor(fallback);
          continue;
        }
        if (resp.status !== 429 && resp.status < 500) break;
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }

      // Backend proxy still failing or throttled — try the mirror directly
      // before giving up. Previously 429 skipped this fallback entirely.
      if (!resp || resp.status === 429 || resp.status >= 500) {
        const direct = await directFetch().catch(() => null);
        if (direct && direct.status !== 429 && direct.status < 500) resp = direct;
      }

      if (!resp) {
        return new Response(
          JSON.stringify({
            error: "source_unavailable",
            message: "Something went wrong loading this video. Please try again in a moment.",
          }),
          { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }

      // Normalize upstream rate-limit to a real 429 so the client can react.
      if (await isRateLimited(resp)) {
        return new Response(
          JSON.stringify({ error: "rate_limited", message: "Source is busy. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json", "Retry-After": "30" } },
        );
      }

      // Never leak raw upstream 5xx (502/500) to the player — it can't recover
      // from those. Present a clean, retryable error instead.
      if (resp.status >= 500) {
        return new Response(
          JSON.stringify({
            error: "source_unavailable",
            message: "Something went wrong loading this video. Please try again in a moment.",
          }),
          { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }


      const respHeaders = new Headers(resp.headers);
      respHeaders.delete("content-encoding");
      respHeaders.delete("transfer-encoding");
      for (const [k, v] of Object.entries(corsHeaders)) respHeaders.set(k, v);
      respHeaders.set("Access-Control-Expose-Headers", "content-length, content-range, accept-ranges");
      return new Response(resp.body, { status: resp.status, headers: respHeaders });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
