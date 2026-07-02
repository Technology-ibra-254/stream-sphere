// PlexHD proxy edge function. Keeps X-AUTH-KEY and proxy token server-side.
// Client hits: /functions/v1/plexhd-proxy?action=<action>&...
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const BASE = Deno.env.get("PLEXHD_BASE_URL") ?? "https://plexhd-server.pages.dev";
const API_KEY = Deno.env.get("PLEXHD_API_KEY") ?? "";
const TOKEN = Deno.env.get("PLEXHD_TOKEN") ?? "";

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

function buildUrl(path: string, params: URLSearchParams, extra: Record<string, string> = {}) {
  const u = new URL(BASE + path);
  for (const [k, v] of params.entries()) {
    if (k === "action") continue;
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

    // --- JSON endpoints (X-AUTH-KEY) ---
    if (JSON_ACTIONS[action]) {
      const target = buildUrl(JSON_ACTIONS[action], url.searchParams);
      const resp = await fetch(target, { headers: { "X-AUTH-KEY": API_KEY } });
      const text = await resp.text();
      let body = text;
      // For vid-source we rewrite stream/caption URLs so token stays hidden.
      if (action === "vid-source" && resp.ok) {
        try {
          const json = JSON.parse(text);
          // Edge functions are always served over https AND under /functions/v1/.
          // Inside the runtime url.pathname is `/plexhd-proxy` (no `/functions/v1/`),
          // so rewriting from that would 404. Force the public path.
          const origin = url.origin.replace(/^http:/, "https:");
          const base = `${origin}/functions/v1/plexhd-proxy`;
          const rewriteStream = (s: string, filename?: string) => {
            const q = new URLSearchParams({ action: "stream", url: s });
            if (filename) q.set("filename", filename);
            return `${base}?${q.toString()}`;
          };
          const rewriteDownload = (s: string, filename: string) =>
            `${base}?${new URLSearchParams({ action: "download", url: s, filename }).toString()}`;
          const rewriteSub = (s: string) =>
            `${base}?${new URLSearchParams({ action: "subtitle", url: s }).toString()}`;
          if (Array.isArray(json.stream)) {
            json.stream = json.stream.map((s: { url: string; quality: number }) => ({
              ...s,
              url: rewriteStream(s.url),
              downloadUrl: rewriteDownload(s.url, `stream_${s.quality}p.mp4`),
            }));
          }
          if (Array.isArray(json.caption)) {
            json.caption = json.caption.map((c: { url: string }) => ({
              ...c,
              url: rewriteSub(c.url),
            }));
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
      const extra: Record<string, string> = { token: TOKEN };
      const filename = url.searchParams.get("filename");
      if (filename) extra.filename = filename;
      const target = buildUrl(PROXY_ACTIONS[action], url.searchParams, extra);

      const forwardHeaders: HeadersInit = {};
      const range = req.headers.get("range");
      if (range) (forwardHeaders as Record<string, string>)["Range"] = range;

      const resp = await fetch(target, { headers: forwardHeaders });
      const respHeaders = new Headers(resp.headers);
      // Strip hop-by-hop/CORS-blocking headers, add ours.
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
