/**
 * Persistent cache for category thumbnail posters.
 *
 * The home page shows a tiny poster next to each category title (Trending,
 * Action, From Korea, …). Without caching, that poster is picked from the
 * first item of a freshly fetched list — which means the icon is empty on the
 * initial render and shifts every time TMDB returns a different order.
 *
 * This tiny module stores the last known poster URL per category key in
 * localStorage so:
 *  - On repeat visits the thumbnail renders instantly (no network wait).
 *  - When TMDB data arrives, we upsert the newest poster for next time.
 *  - Category rows don't visually pop-in as data loads.
 */
const STORAGE_KEY = "iblix_category_thumbs_v1";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

type Entry = { url: string; ts: number };
type Store = Record<string, Entry>;

let memory: Store | null = null;

const read = (): Store => {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Store) : {};
    // Drop stale entries so we don't hold on to dead poster URLs forever.
    const now = Date.now();
    for (const k of Object.keys(parsed)) {
      if (!parsed[k]?.url || now - (parsed[k]?.ts ?? 0) > MAX_AGE_MS) {
        delete parsed[k];
      }
    }
    memory = parsed;
  } catch {
    memory = {};
  }
  return memory!;
};

const write = (store: Store) => {
  memory = store;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Quota / private mode — in-memory cache still works for the session.
  }
};

export const getCachedThumb = (key: string): string | undefined => {
  return read()[key]?.url;
};

export const setCachedThumb = (key: string, url: string | undefined) => {
  if (!url) return;
  const store = read();
  const existing = store[key];
  if (existing?.url === url) return;
  store[key] = { url, ts: Date.now() };
  write(store);
};
