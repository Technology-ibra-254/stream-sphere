// Direct-to-source fallback.
//
// Normally every request goes through the `plexhd-proxy` edge function so the
// streaming credentials never touch the browser. When that function is
// unavailable (backend paused / stale deployment), playback would be dead in
// the water — so this module talks to the streaming server directly and plays
// through its own `/api/stream/streaming-proxy` route.
//
// NOTE: the values below ship in the client bundle. Keep them in sync with the
// backend secrets and rotate them if they ever need to be private again.
export const DIRECT_BASE = (
  (import.meta.env.VITE_PLEXHD_BASE_URL as string | undefined) ||
  "https://streamapinuxt.hdplexv.workers.dev"
).replace(/\/+$/, "");

const DIRECT_KEY =
  (import.meta.env.VITE_PLEXHD_API_KEY as string | undefined) ||
  "plexhd-H8k3N7pQ2rT6vW1xY9zA4bC5dE0fG2mJ";

const DIRECT_TOKEN =
  (import.meta.env.VITE_PLEXHD_TOKEN as string | undefined) ||
  "dl_Xk9Mn2Pq7Rv4Wz8Yb3Cs6Ft1Eu0Jh5L";

interface RawStream {
  id?: string | number;
  quality?: number;
  sizeBytes?: number;
  sizeMB?: number;
  sizeGB?: string;
  url?: string;
}
interface RawCaption {
  id?: string | number;
  lan?: string;
  lanName?: string;
  url?: string;
  size?: string;
  delay?: number;
}

/** Route a raw mirror URL through the streaming server's own proxy. */
export function directProxyUrl(rawUrl: string, filename?: string): string {
  const q = new URLSearchParams({ url: rawUrl, token: DIRECT_TOKEN });
  if (filename) q.set("filename", filename);
  return `${DIRECT_BASE}/api/stream/streaming-proxy?${q.toString()}`;
}

async function directJson<T>(path: string, params: Record<string, string | number>): Promise<T> {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) q.set(k, String(v));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch(`${DIRECT_BASE}/api/stream/${path}?${q.toString()}`, {
      headers: { "X-AUTH-KEY": DIRECT_KEY },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`direct_${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export interface DirectVidSource {
  stream: {
    id: string;
    quality: number;
    sizeBytes?: number;
    sizeMB?: number;
    sizeGB?: string;
    url: string;
    directUrl?: string;
    downloadUrl: string;
  }[];
  caption: {
    id: string;
    lan: string;
    lanName: string;
    url: string;
    size?: string;
    delay?: number;
  }[];
}

/** Fetch playback sources straight from the streaming server. */
export async function directVidSource(
  detailPath: string,
  sea = 0,
  eps = 0,
  title?: string,
): Promise<DirectVidSource> {
  const raw = await directJson<{ stream?: RawStream[]; caption?: RawCaption[] }>("vid-source", {
    detailPath,
    sea,
    eps,
  });

  const safeName = (title || detailPath).replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "");

  const stream = (raw.stream ?? [])
    .filter((s): s is RawStream & { url: string } => typeof s.url === "string" && !!s.url)
    .map((s) => ({
      id: String(s.id ?? s.quality ?? Math.random()),
      quality: Number(s.quality ?? 0),
      sizeBytes: s.sizeBytes,
      sizeMB: s.sizeMB,
      sizeGB: s.sizeGB,
      // Play through the streaming server's proxy (handles referer/range),
      // but keep the raw URL so the player can try the viewer's own IP first.
      url: directProxyUrl(s.url),
      directUrl: s.url,
      downloadUrl: directProxyUrl(s.url, `${safeName}-${s.quality ?? ""}.mp4`),
    }))
    .sort((a, b) => b.quality - a.quality);

  const caption = (raw.caption ?? [])
    .filter((c): c is RawCaption & { url: string } => typeof c.url === "string" && !!c.url)
    .map((c) => ({
      id: String(c.id ?? c.lan ?? Math.random()),
      lan: String(c.lan ?? ""),
      lanName: String(c.lanName ?? c.lan ?? ""),
      url: directProxyUrl(c.url),
      size: c.size,
      delay: c.delay,
    }));

  return { stream, caption };
}
