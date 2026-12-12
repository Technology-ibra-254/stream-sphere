// PlexHD metadata and source lookup go through Supabase Edge Functions; video
// playback and downloads use the direct URLs returned by the source API.
import { supabase } from "@/integrations/supabase/client";
import { GENERIC_ERROR_MESSAGE, NETWORK_ERROR_MESSAGE, SOURCE_UNAVAILABLE_MESSAGE } from "@/lib/user-error";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const FN_URL = `${SUPABASE_URL}/functions/v1/plexhd-proxy`;

export interface PlexHDSearchItem {
  subjectId: string;
  type: number; // 1 movie, 2 series
  title: string;
  description?: string;
  imdbRatingValue?: string;
  imageUrl?: string;
  releaseDate?: string;
  genre?: string;
  duration?: number | string;
  detailPath: string;
  countryName?: string;
  adult?: boolean | string | number;
  isAdult?: boolean | string | number;
  is_adult?: boolean | string | number;
  containsNudity?: boolean | string | number;
  contains_nudity?: boolean | string | number;
  explicit?: boolean | string | number;
  contentRating?: string;
  tags?: string[];
}

export interface PlexHDPager {
  hasMore: boolean;
  nextPage?: string;
  page?: string;
  perPage?: number;
  totalCount?: number;
}

export interface PlexHDStream {
  id: string;
  quality: number;
  sizeBytes?: number;
  sizeMB?: number;
  sizeGB?: string;
  url: string;           // Direct streamUrl returned by the streaming API
  downloadUrl: string;   // Direct downloadUrl returned by the streaming API
}

export interface PlexHDCaption {
  id: string;
  lan: string;
  lanName: string;
  url: string;           // proxied subtitle URL
  size?: string;
  delay?: number;
}

export interface PlexHDVidSource {
  stream: PlexHDStream[];
  caption: PlexHDCaption[];
}

export const vidSourceParams = (subjectId: string, sea = 0, eps = 0) => ({
  id: subjectId,
  sea,
  eps,
});

export interface PlexHDStar {
  staffId: string;
  staffType: number;
  name: string;
  character?: string;
  avatarUrl?: string;
  detailPath?: string;
}

export interface PlexHDSeasonRes {
  resolution: number;
  epNum: number;
}

export interface PlexHDSeason {
  se: number;
  maxEp: number;
  allEp?: string;
  resolutions?: PlexHDSeasonRes[];
}

export interface PlexHDDetails {
  subject: {
    subjectId: string;
    subjectType: number;
    title: string;
    description?: string;
    releaseDate?: string;
    duration?: number;
    genre?: string;
    countryName?: string;
    imdbRatingValue?: string;
    imdbRatingCount?: number;
    detailPath: string;
    cover?: { url: string };
    trailer?: { videoAddress?: { url: string }; cover?: { url: string } };
    subtitles?: string;
    postTitle?: string;
  };
  star?: PlexHDStar[];
  resource?: {
    seasons?: PlexHDSeason[];
    source?: unknown;
    uploadBy?: unknown;
  };
}

export async function fetchJsonWithRetry<T>(
  url: string,
  headers: HeadersInit,
  options: {
    maxAttempts?: number;
    timeoutMs?: number;
    retryDelayMs?: number;
    fetchImpl?: typeof fetch;
  } = {},
): Promise<T> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const maxAttempts = options.maxAttempts ?? 2;
  const timeoutMs = options.timeoutMs ?? 8_000;
  const retryDelayMs = options.retryDelayMs ?? 250;

  let lastErr: unknown = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, { headers, signal: controller.signal });
      if (res.ok) return (await res.json()) as T;

      const friendly = new Error(
        res.status === 503 ? SOURCE_UNAVAILABLE_MESSAGE : GENERIC_ERROR_MESSAGE,
      );
      if (res.status !== 429 && res.status < 500) throw friendly;
      lastErr = friendly;
    } catch (err) {
      lastErr = err instanceof TypeError || (err instanceof DOMException && err.name === "AbortError")
        ? new Error(NETWORK_ERROR_MESSAGE)
        : err;
    } finally {
      clearTimeout(timer);
    }

    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, retryDelayMs * attempt));
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error(GENERIC_ERROR_MESSAGE);
}

async function callJson<T>(
  action: string,
  params: Record<string, string | number>,
  retryOptions: { maxAttempts?: number; timeoutMs?: number } = {},
): Promise<T> {
  const q = new URLSearchParams({ action });
  for (const [k, v] of Object.entries(params)) q.set(k, String(v));
  const { data: { session } } = await supabase.auth.getSession();
  const headers: HeadersInit = {};
  const anonKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;
  if (anonKey) (headers as Record<string, string>)["apikey"] = anonKey;
  const token = session?.access_token || anonKey;
  if (token) (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;

  // Keep startup fast: cold edge-function calls should fail quickly and fall
  // back to the next source instead of sitting in a long retry loop.
  const url = `${FN_URL}?${q.toString()}`;
  return fetchJsonWithRetry<T>(url, headers, {
    maxAttempts: retryOptions.maxAttempts ?? 2,
    timeoutMs: retryOptions.timeoutMs ?? 8_000,
    retryDelayMs: 250,
  });
}

// In-memory + persistent localStorage caches (24h TTL) so revisiting a title
// skips network round-trips across sessions. Aggressively caches resolved
// detailPaths (title→PlexHD id) and vidSource results (playable stream URLs +
// captions), which are by far the heaviest edge-function calls.
const RESOLVE_CACHE = new Map<string, { detailPath: string; subjectId: string } | null>();
const VID_CACHE = new Map<string, { value: PlexHDVidSource; expires: number }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h for catalogue/detail matches
const VID_CACHE_TTL_MS = 6 * 60 * 1000; // signed playback URLs expire quickly; keep them fresh

export function isFreshDirectUrl(raw: string | undefined, minimumLifetimeSeconds = 90): boolean {
  if (!raw) return false;
  try {
    const value = new URL(raw).searchParams.get("t");
    if (!value) return true;
    const parsed = Number(value);
    // `t` is not always a timestamp; some hosts use it as an opaque signature.
    // Only reject links whose value is unambiguously a numeric Unix expiry.
    if (!/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(parsed)) return true;
    const expiresAt = parsed > 10_000_000_000 ? parsed : parsed * 1000;
    // Several hosts use `t` as the issue time, not the expiry, and keep serving
    // the link long afterwards. Only discard links that are very old, otherwise
    // perfectly playable sources get thrown away and playback fails with 503.
    const GRACE_MS = 12 * 60 * 60 * 1000;
    return expiresAt + GRACE_MS > Date.now() + minimumLifetimeSeconds * 1000;

  } catch {
    return false;
  }
}

export function getStartupStreamIndex(streams: Pick<PlexHDStream, "quality">[]): number {
  if (!streams.length) return 0;
  const maxStartupQuality = 720;
  const eligible = streams
    .map((stream, index) => ({ index, quality: stream.quality }))
    .filter((stream) => stream.quality <= maxStartupQuality);
  if (!eligible.length) {
    return streams.reduce((lowestIndex, stream, index) =>
      stream.quality < streams[lowestIndex].quality ? index : lowestIndex, 0);
  }
  return eligible.reduce((best, stream) =>
    stream.quality > best.quality ? stream : best).index;
}

function hasFreshPlaybackUrl(value: PlexHDVidSource | null | undefined): value is PlexHDVidSource {
  return !!value?.stream?.some((stream) => isFreshDirectUrl(stream.url));
}

function lsRead<T>(key: string): { value: T; expires: number } | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { v: T; e: number };
    if (!parsed.e) return null;
    return { value: parsed.v, expires: parsed.e };
  } catch { return null; }
}

function lsGet<T>(key: string): T | null {
  const cached = lsRead<T>(key);
  if (!cached) return null;
  if (cached.expires < Date.now()) {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
    return null;
  }
  return cached.value;
}
function lsSet(key: string, value: unknown, ttl = CACHE_TTL_MS) {
  try { localStorage.setItem(key, JSON.stringify({ v: value, e: Date.now() + ttl })); }
  catch {
    // Quota exceeded — evict old plexhd entries.
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith("plexhd:")) localStorage.removeItem(k);
      }
      localStorage.setItem(key, JSON.stringify({ v: value, e: Date.now() + ttl }));
    } catch { /* give up */ }
  }
}

export function normalizeVidSource(source: unknown): PlexHDVidSource {
  const data = source && typeof source === "object" && !Array.isArray(source)
    ? source as Record<string, unknown>
    : {};
  const rawStreams = Array.isArray(source)
    ? source
    : Array.isArray(data.stream)
      ? data.stream
      : Array.isArray(data.streams)
        ? data.streams
        : typeof data.streamUrl === "string"
          ? [data]
          : [];

  return {
    stream: rawStreams.flatMap((entry, index) => {
      if (!entry || typeof entry !== "object") return [];
      const item = entry as Record<string, unknown>;
      const url = typeof item.streamUrl === "string" ? item.streamUrl : item.url;
      if (typeof url !== "string" || !url || typeof item.downloadUrl !== "string" || !item.downloadUrl) {
        return [];
      }

      const qualityValue = item.quality ?? item.resolution;
      const quality = typeof qualityValue === "number"
        ? qualityValue
        : Number.parseInt(String(qualityValue ?? "").replace(/[^\d]/g, ""), 10) || 0;
      const sizeBytes = typeof item.sizeBytes === "number"
        ? item.sizeBytes
        : typeof item.size === "number"
          ? item.size
          : undefined;

      return [{
        id: String(item.id ?? `${quality || "source"}-${index}`),
        quality,
        sizeBytes,
        sizeMB: typeof item.sizeMB === "number"
          ? item.sizeMB
          : sizeBytes === undefined
            ? undefined
            : sizeBytes / (1024 * 1024),
        sizeGB: typeof item.sizeGB === "string" ? item.sizeGB : undefined,
        url,
        downloadUrl: item.downloadUrl,
      }];
    }),
    caption: Array.isArray(data.caption)
      ? data.caption.flatMap((entry, index) => {
          if (!entry || typeof entry !== "object") return [];
          const item = entry as Record<string, unknown>;
          if (typeof item.url !== "string" || !item.url) return [];
          return [{
            id: String(item.id ?? item.lan ?? `caption-${index}`),
            lan: String(item.lan ?? ""),
            lanName: String(item.lanName ?? item.lan ?? ""),
            url: item.url,
            size: typeof item.size === "string" ? item.size : undefined,
            delay: typeof item.delay === "number" ? item.delay : undefined,
          }];
        })
      : [],
  };
}

/**
 * Catalogue reads change slowly, so serve them from a persistent cache first.
 * This is what stops every page load (and every browser refresh) from replaying
 * the same listing/search requests through the edge function.
 */
const LIST_TTL_MS = 30 * 60 * 1000;
const LIST_MEM = new Map<string, { value: unknown; expires: number }>();

async function cachedCall<T>(
  action: string,
  params: Record<string, string | number>,
  ttl = LIST_TTL_MS,
): Promise<T> {
  const key = `plexhd:c:${action}:${JSON.stringify(params)}`;
  const mem = LIST_MEM.get(key);
  if (mem && mem.expires > Date.now()) return mem.value as T;
  const persisted = lsRead<T>(key);
  if (persisted && persisted.expires > Date.now()) {
    LIST_MEM.set(key, { value: persisted.value, expires: Date.now() + ttl });
    return persisted.value;
  }
  try {
    const fresh = await callJson<T>(action, params);
    LIST_MEM.set(key, { value: fresh, expires: Date.now() + ttl });
    lsSet(key, fresh, ttl);
    return fresh;
  } catch (error) {
    const stale = persisted?.value ?? mem?.value;
    if (stale !== undefined) {
      LIST_MEM.set(key, { value: stale, expires: Date.now() + 30_000 });
      return stale as T;
    }
    throw error;
  }
}

export const plexhd = {
  search: (keyword: string, page = 1) =>
    cachedCall<{ items: PlexHDSearchItem[]; pager?: PlexHDPager }>("search", { keyword, page }),

  // ---------- Native catalog endpoints ----------
  home: () => cachedCall<{ data: PlexHDSearchItem[] }>("home", {}),
  trending: () => cachedCall<{ response: PlexHDSearchItem[] }>("trending", {}),
  rankingList: () => cachedCall<{ response: PlexHDSearchItem[] }>("ranking-list", {}),
  filter: (params: { type?: 1 | 2; genre?: string; country?: string; page?: number | string }) =>
    cachedCall<{ items: PlexHDSearchItem[]; pager?: PlexHDPager }>("filter", {
      ...(params.type ? { type: params.type } : {}),
      ...(params.genre ? { genre: params.genre } : {}),
      ...(params.country ? { country: params.country } : {}),
      page: params.page ?? 1,
    }),

  details: (subjectId: string) =>
    cachedCall<PlexHDDetails>("movie-details", { id: subjectId }, 24 * 60 * 60 * 1000),


  clearVidSource(subjectId: string, sea = 0, eps = 0) {
    const key = `plexhd:vid:v2:${subjectId}:${sea}:${eps}`;
    VID_CACHE.delete(key);
    VID_CACHE.delete(`${key}:api`);
    try {
      localStorage.removeItem(key);
      localStorage.removeItem(`${key}:api`);
    } catch { /* ignore */ }
  },

  async vidSource(
    subjectId: string,
    sea = 0,
    eps = 0,
    opts?: { forceRefresh?: boolean; apiOnly?: boolean; skipStreamApi?: boolean },
  ): Promise<PlexHDVidSource> {
    const baseKey = `plexhd:vid:v2:${subjectId}:${sea}:${eps}`;
    const key = opts?.apiOnly ? `${baseKey}:api` : baseKey;
    if (opts?.forceRefresh) {
      VID_CACHE.delete(key);
      try { localStorage.removeItem(key); } catch { /* ignore */ }
    } else {
      // Signed playback URLs stay valid for a few minutes — reuse them instead
      // of re-minting on every mount / episode revisit.
      const mem = VID_CACHE.get(key);
       if (mem && mem.expires > Date.now() && hasFreshPlaybackUrl(mem.value)) return mem.value;
       if (mem && !hasFreshPlaybackUrl(mem.value)) VID_CACHE.delete(key);
      const persisted = lsGet<PlexHDVidSource>(key);
       if (hasFreshPlaybackUrl(persisted)) {
        VID_CACHE.set(key, { value: persisted, expires: Date.now() + VID_CACHE_TTL_MS });
        return persisted;
      }
    }

    const remember = (value: PlexHDVidSource) => {
       if (hasFreshPlaybackUrl(value)) {
        VID_CACHE.set(key, { value, expires: Date.now() + VID_CACHE_TTL_MS });
        lsSet(key, value, VID_CACHE_TTL_MS);
      }
      return value;
    };



    // Signed-in users get direct source URLs from the authenticated endpoint
    // (API key injected server-side). Keep this fast so playback starts
    // immediately instead of waiting on a long cold edge-function retry loop.
    const { data: { session } } = await supabase.auth.getSession();
    if (opts?.apiOnly && !session?.access_token) {
      throw new Error(SOURCE_UNAVAILABLE_MESSAGE);
    }
    if (!opts?.skipStreamApi && session?.access_token) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5_000);
      try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/plexhd-stream-url`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
              import.meta.env.VITE_SUPABASE_ANON_KEY) as string,
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify(vidSourceParams(subjectId, sea, eps)),
          signal: controller.signal,
        });
        if (res.ok) {
          const json = normalizeVidSource(await res.json());
          if (json.stream?.length) return remember(json);
        }
      } catch (error) {
        if (opts?.apiOnly) {
          throw error instanceof Error ? error : new Error(SOURCE_UNAVAILABLE_MESSAGE);
        }
      }
      finally { clearTimeout(timer); }
    }
    if (opts?.apiOnly) throw new Error(SOURCE_UNAVAILABLE_MESSAGE);

    let lastVidSourceError: unknown = null;
    try {
      const res = normalizeVidSource(await callJson<unknown>(
        "vid-source",
        vidSourceParams(subjectId, sea, eps),
        { maxAttempts: 1, timeoutMs: 6_000 },
      ));
      if (res.stream?.length) return remember(res);
    } catch (err) {
      // Try the public metadata endpoint when the authenticated endpoint fails.
      lastVidSourceError = err;
    }

    throw lastVidSourceError instanceof Error
      ? lastVidSourceError
      : new Error(SOURCE_UNAVAILABLE_MESSAGE);


  },




  // Given a TMDB title, find best matching PlexHD detailPath.
  // Uses multiple signals to avoid picking the wrong movie/series:
  //   - normalized title / original title match
  //   - release year (strict for movies: within +/- 1 year)
  //   - runtime match (within 5 min of TMDB runtime = strong evidence)
  //   - imdb rating presence
  // `mediaType`: "movie" (type=1) or "tv" (type=2) filters out music videos, clips, etc.
  async resolveDetailPath(
    title: string,
    year?: string,
    mediaType?: "movie" | "tv",
    opts?: { originalTitle?: string; runtimeMinutes?: number },
  ): Promise<{ detailPath: string; subjectId: string } | null> {
    const originalTitle = opts?.originalTitle && opts.originalTitle !== title ? opts.originalTitle : undefined;
    const runtimeMin = opts?.runtimeMinutes;
    const cacheKey = `plexhd:resolve:${mediaType || "any"}:${title}:${year || ""}:${originalTitle || ""}:${runtimeMin || ""}`;
    if (RESOLVE_CACHE.has(cacheKey)) return RESOLVE_CACHE.get(cacheKey)!;
    const cached = lsGet<{ detailPath: string; subjectId: string } | { miss: true }>(cacheKey);
    if (cached) {
      // Negative results are cached too, so a title with no upstream match
      // doesn't replay a burst of searches on every page load.
      const value = "miss" in cached ? null : cached;
      RESOLVE_CACHE.set(cacheKey, value);
      return value;
    }


    const norm = (s: string) =>
      s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    // Strip trailing season markers like "S1", "S1-S5" that PlexHD appends to TV titles.
    const stripSeason = (s: string) =>
      s.replace(/\s+s\d+(?:\s*-\s*s\d+)?\s*$/i, "").trim();
    const t = norm(title);
    const tOrig = originalTitle ? norm(originalTitle) : "";
    const expectedType = mediaType === "movie" ? 1 : mediaType === "tv" ? 2 : null;
    const yearNum = year ? Number(year) : NaN;

    // Keep the search budget small: at most two lookups per title. Extra
    // keyword variants rarely change the winner but multiply egress.
    const tryKeywords = [
      title,
      originalTitle || (title.includes(":") ? title.split(":")[0] : ""),
    ].filter(Boolean) as string[];
    const seen = new Set<string>();


    // Threshold: for movies with year we require strong evidence (title+year OR title+runtime).
    const minScore = mediaType === "movie" && year ? 18 : mediaType === "tv" ? 15 : 10;

    let globalBest: { it: PlexHDSearchItem; score: number } | null = null;
    let sawSuccessfulSearch = false;

    for (const kw of tryKeywords) {
      if (!kw || seen.has(kw)) continue;
      seen.add(kw);
      try {
        const r = await plexhd.search(kw);
        sawSuccessfulSearch = true;
        if (!r.items?.length) continue;
        const scored = r.items
          .filter((it) => (expectedType ? it.type === expectedType : it.type === 1 || it.type === 2))
          // Strict year filter for movies: PlexHD release year must be within +/- 1 of TMDB year.
          .filter((it) => {
            if (mediaType !== "movie" || !year || !it.releaseDate) return true;
            const iy = Number(it.releaseDate.slice(0, 4));
            return !isNaN(iy) && Math.abs(iy - yearNum) <= 1;
          })
          .map((it) => {
            const cleanTitle = norm(stripSeason(it.title));
            let score = 0;
            // Title match (English or original)
            if (cleanTitle === t || (tOrig && cleanTitle === tOrig)) score += 20;
            else if (cleanTitle.startsWith(t) || (tOrig && cleanTitle.startsWith(tOrig))) score += 10;
            else if (cleanTitle.includes(t) || (tOrig && cleanTitle.includes(tOrig))) score += 5;
            // Year
            if (year && it.releaseDate?.startsWith(year)) score += 8;
            else if (year && it.releaseDate) {
              const iy = Number(it.releaseDate.slice(0, 4));
              if (!isNaN(iy) && Math.abs(iy - yearNum) === 1) score += 3;
            }
            // Runtime — strongest independent signal after title.
            // PlexHD `duration` is in seconds for movies.
            if (runtimeMin && it.duration && it.type === 1) {
              const itMin = Number(it.duration) / 60;
              const diff = Math.abs(itMin - runtimeMin);
              if (diff <= 5) score += 12;
              else if (diff <= 15) score += 4;
              else if (diff > 40) score -= 8; // clearly a different movie
            }
            if (it.imdbRatingValue) score += 1;
            return { it, score };
          });
        scored.sort((a, b) => b.score - a.score);
        const best = scored[0];
        if (best && (!globalBest || best.score > globalBest.score)) globalBest = best;
        if (best && best.score >= minScore) {
          const result = { detailPath: best.it.detailPath, subjectId: best.it.subjectId };
          RESOLVE_CACHE.set(cacheKey, result);
          lsSet(cacheKey, result);
          return result;
        }
      } catch {
        // try next keyword
      }
    }

    // If nothing crossed the strict threshold but we have a clearly title-matching
    // candidate (score >= 10), fall back to it to avoid unnecessary "unavailable".
    if (globalBest && globalBest.score >= 10) {
      const result = { detailPath: globalBest.it.detailPath, subjectId: globalBest.it.subjectId };
      RESOLVE_CACHE.set(cacheKey, result);
      lsSet(cacheKey, result);
      return result;
    }

    // Only persist a miss when at least one search actually succeeded — a
    // genuine "not on the source" answer. If every lookup failed (flaky
    // network, busy source), don't cache anything so the next tap on Play
    // re-attempts immediately instead of staying locked out for an hour.
    if (sawSuccessfulSearch) {
      RESOLVE_CACHE.set(cacheKey, null);
      lsSet(cacheKey, { miss: true }, 60 * 60 * 1000);
    }
    return null;

  },
};
