import { useEffect } from "react";
import { posterUrl } from "@/lib/tmdb";
import { useTmdbMatch } from "@/hooks/use-tmdb-match";

const CACHE_PREFIX = "tmdb-poster:v2:";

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
  const matchQuery = useTmdbMatch(title && cached === null ? title : undefined, isTV ? "tv" : "movie", year);
  const match = matchQuery.data;
  const resolved = cached ?? (match?.poster_path ? posterUrl(match.poster_path, "w500") : "");

  useEffect(() => {
    if (title && cached === null && matchQuery.isSuccess) {
      writeCache(key, match?.poster_path ? posterUrl(match.poster_path, "w500") : "");
    }
  }, [cached, key, match?.poster_path, matchQuery.isSuccess, title]);

  return resolved || fallback || "";
};
