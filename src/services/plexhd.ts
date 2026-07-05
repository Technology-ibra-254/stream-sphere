// PlexHD client service. All requests go through the Supabase edge function
// `plexhd-proxy` so PLEXHD_API_KEY and PLEXHD_TOKEN never touch the browser.
import { supabase } from "@/integrations/supabase/client";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const FN_URL = `${SUPABASE_URL}/functions/v1/plexhd-proxy`;

export interface PlexHDSearchItem {
  subjectId: string;
  type: number; // 1 movie, 2 series
  title: string;
  imdbRatingValue?: string;
  imageUrl?: string;
  releaseDate?: string;
  genre?: string;
  duration?: number;
  detailPath: string;
  countryName?: string;
}

export interface PlexHDStream {
  id: string;
  quality: number;
  sizeBytes?: number;
  sizeMB?: number;
  sizeGB?: string;
  url: string;           // proxied stream URL (already routed through edge fn)
  downloadUrl: string;   // proxied download URL with filename attachment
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

async function callJson<T>(action: string, params: Record<string, string | number>): Promise<T> {
  const q = new URLSearchParams({ action });
  for (const [k, v] of Object.entries(params)) q.set(k, String(v));
  const { data: { session } } = await supabase.auth.getSession();
  const headers: HeadersInit = {};
  const anonKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;
  if (anonKey) (headers as Record<string, string>)["apikey"] = anonKey;
  const token = session?.access_token || anonKey;
  if (token) (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${FN_URL}?${q.toString()}`, { headers });
  if (!res.ok) throw new Error(`PlexHD ${action} failed: ${res.status}`);
  return res.json() as Promise<T>;
}

// In-memory + sessionStorage caches so revisiting a title skips network round-trips.
const RESOLVE_CACHE = new Map<string, { detailPath: string; subjectId: string } | null>();
const VID_CACHE = new Map<string, PlexHDVidSource>();

function ssGet<T>(key: string): T | null {
  try { const v = sessionStorage.getItem(key); return v ? (JSON.parse(v) as T) : null; } catch { return null; }
}
function ssSet(key: string, value: unknown) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}

export const plexhd = {
  search: (keyword: string, page = 1) =>
    callJson<{ items: PlexHDSearchItem[]; pager?: unknown }>("search", { keyword, page }),

  async vidSource(detailPath: string, sea = 0, eps = 0): Promise<PlexHDVidSource> {
    const key = `plexhd:vid:${detailPath}:${sea}:${eps}`;
    if (VID_CACHE.has(key)) return VID_CACHE.get(key)!;
    const cached = ssGet<PlexHDVidSource>(key);
    if (cached) { VID_CACHE.set(key, cached); return cached; }
    const res = await callJson<PlexHDVidSource>("vid-source", { detailPath, sea, eps });
    VID_CACHE.set(key, res);
    ssSet(key, res);
    return res;
  },


  // Given a TMDB title, find best matching PlexHD detailPath.
  // `mediaType`: "movie" (type=1) or "tv" (type=2) filters out music videos, clips, etc.
  async resolveDetailPath(
    title: string,
    year?: string,
    mediaType?: "movie" | "tv",
  ): Promise<{ detailPath: string; subjectId: string } | null> {
    const cacheKey = `plexhd:resolve:${mediaType || "any"}:${title}:${year || ""}`;
    if (RESOLVE_CACHE.has(cacheKey)) return RESOLVE_CACHE.get(cacheKey)!;
    const cached = ssGet<{ detailPath: string; subjectId: string }>(cacheKey);
    if (cached) { RESOLVE_CACHE.set(cacheKey, cached); return cached; }

    const norm = (s: string) =>
      s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    // Strip trailing season markers like "S1", "S1-S5" that PlexHD appends to TV titles.
    const stripSeason = (s: string) =>
      s.replace(/\s+s\d+(?:\s*-\s*s\d+)?\s*$/i, "").trim();
    const t = norm(title);
    const expectedType = mediaType === "movie" ? 1 : mediaType === "tv" ? 2 : null;

    const tryKeywords = [title, title.split(":")[0], title.split(" ").slice(0, 3).join(" ")];
    const seen = new Set<string>();

    for (const kw of tryKeywords) {
      if (!kw || seen.has(kw)) continue;
      seen.add(kw);
      try {
        const r = await plexhd.search(kw);
        if (!r.items?.length) continue;
        const scored = r.items
          .filter((it) => (expectedType ? it.type === expectedType : it.type === 1 || it.type === 2))
          .map((it) => {
            const cleanTitle = norm(stripSeason(it.title));
            let score = 0;
            if (cleanTitle === t) score += 20;
            else if (cleanTitle.startsWith(t)) score += 10;
            else if (cleanTitle.includes(t)) score += 5;
            if (year && it.releaseDate?.startsWith(year)) score += 8;
            // Prefer entries with an IMDb rating (real titles vs junk).
            if (it.imdbRatingValue) score += 1;
            return { it, score };
          });
        scored.sort((a, b) => b.score - a.score);
        const best = scored[0];
        if (best && best.score >= 5) {
          const result = { detailPath: best.it.detailPath, subjectId: best.it.subjectId };
          RESOLVE_CACHE.set(cacheKey, result);
          ssSet(cacheKey, result);
          return result;
        }
      } catch {
        // try next keyword
      }
    }
    RESOLVE_CACHE.set(cacheKey, null);
    return null;

  },
};
