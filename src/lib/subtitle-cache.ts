/**
 * Persistent subtitle cache.
 *
 * Caption files are fetched through the streaming proxy, so re-downloading the
 * same track every time a title is opened is pure wasted egress. Converted VTT
 * text is stored in the Cache Storage API (large-file friendly, survives
 * reloads) with an in-memory layer on top for the current session.
 */

const CACHE_NAME = "iblix-subtitles-v1";
const MEM = new Map<string, string>();
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Stable key for a caption track. */
export const captionKey = (detailPath: string, id: string | number, sea = 0, eps = 0) =>
  `https://iblix.local/subtitle/${encodeURIComponent(detailPath)}/${sea}/${eps}/${id}`;

export async function readSubtitle(key: string): Promise<string | null> {
  const mem = MEM.get(key);
  if (mem) return mem;
  try {
    if (typeof caches === "undefined") return null;
    const cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(key);
    if (!hit) return null;
    const stamp = Number(hit.headers.get("x-cached-at") || 0);
    if (!stamp || Date.now() - stamp > TTL_MS) {
      await cache.delete(key);
      return null;
    }
    const text = await hit.text();
    if (!text) return null;
    MEM.set(key, text);
    return text;
  } catch {
    return null;
  }
}

export async function writeSubtitle(key: string, vtt: string): Promise<void> {
  MEM.set(key, vtt);
  try {
    if (typeof caches === "undefined") return;
    const cache = await caches.open(CACHE_NAME);
    await cache.put(
      key,
      new Response(vtt, {
        headers: { "Content-Type": "text/vtt", "x-cached-at": String(Date.now()) },
      }),
    );
  } catch {
    /* storage unavailable / quota — in-memory copy still helps */
  }
}
