import { useQuery } from "@tanstack/react-query";
import { searchMulti, posterUrl, type PageResult, type Movie } from "@/lib/tmdb";

const CACHE_PREFIX = "tmdb-poster:";

const readCache = (key: string) => {
  try {
    return localStorage.getItem(CACHE_PREFIX + key);
  } catch {
    return null;
  }
};

const writeCache = (key: string, value: string) => {
  try {
    localStorage.setItem(CACHE_PREFIX + key, value);
  } catch {
    /* storage full / unavailable — ignore */
  }
};

const norm = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Resolves a poster image from TMDB for a catalog title.
 * Falls back to the catalog's own image when TMDB has no match.
 */
export const useTmdbPoster = (
  title: string | undefined,
  isTV: boolean,
  year?: string,
  fallback?: string,
) => {
  const key = `${isTV ? "tv" : "movie"}|${norm(title || "")}|${year || ""}`;
  // `null` = never looked up. An empty string is a cached "no poster on TMDB"
  // answer and must not trigger a fresh lookup on every page load.
  const cached = title ? readCache(key) : null;

  const { data } = useQuery({
    queryKey: ["tmdb-poster", key],
    enabled: !!title && cached === null,
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 0,

    queryFn: async () => {
      const res = (await searchMulti(title!)) as PageResult<Movie>;
      const wanted = isTV ? "tv" : "movie";
      const list = (res.results || []).filter((r) => r.poster_path);
      const target = norm(title!);
      const scored = list
        .map((r) => {
          const name = norm(r.title || r.name || "");
          const rYear = (r.release_date || r.first_air_date || "").slice(0, 4);
          let score = 0;
          if (r.media_type === wanted) score += 4;
          if (name === target) score += 4;
          else if (name.includes(target) || target.includes(name)) score += 2;
          if (year && rYear === year) score += 3;
          return { r, score };
        })
        .sort((a, b) => b.score - a.score);
      const best = scored[0];
      const url = best && best.score >= 4 ? posterUrl(best.r.poster_path, "w500") : "";
      writeCache(key, url);
      return url;
    },
  });

  const resolved = cached ?? data ?? "";
  return resolved || fallback || "";
};
