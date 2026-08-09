/**
 * Lightweight, concurrency-limited image prefetcher.
 *
 * Used to warm the browser cache with poster artwork for horizontally
 * scrollable rows that are just below the fold, so scrolling to them feels
 * instant instead of showing shimmer skeletons.
 */

const requested = new Set<string>();
const queue: string[] = [];
let active = 0;

const MAX_CONCURRENT = 4;

const pump = () => {
  while (active < MAX_CONCURRENT && queue.length > 0) {
    const url = queue.shift()!;
    active++;
    const img = new Image();
    // Low priority so real, visible images always win the network.
    try {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = "low";
    } catch {
      /* noop */
    }
    img.decoding = "async";
    const done = () => {
      active--;
      pump();
    };
    img.onload = done;
    img.onerror = done;
    img.src = url;
  }
};

const idle = (cb: () => void) => {
  const ric = (window as unknown as { requestIdleCallback?: (c: () => void, o?: { timeout: number }) => number })
    .requestIdleCallback;
  if (typeof ric === "function") ric(cb, { timeout: 1200 });
  else setTimeout(cb, 200);
};

/** Queue a batch of image URLs for background prefetching (deduped). */
export const prefetchImages = (urls: Array<string | null | undefined>, limit = 12) => {
  if (typeof window === "undefined") return;
  // Respect data-saver / very slow connections.
  const conn = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData) return;
  if (conn?.effectiveType && /(^|-)2g$/.test(conn.effectiveType)) return;

  const batch: string[] = [];
  for (const u of urls) {
    if (batch.length >= limit) break;
    if (!u || requested.has(u)) continue;
    requested.add(u);
    batch.push(u);
  }
  if (batch.length === 0) return;
  queue.push(...batch);
  idle(pump);
};
