import { useQuery } from "@tanstack/react-query";
import {
  searchMulti,
  getMovieDetails,
  getTVDetails,
  type MovieDetails,
  type Movie,
  type PageResult,
} from "@/lib/tmdb";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export interface TmdbMeta {
  rating?: string;
  year?: string;
  runtime?: string;
  genres: string[];
  seasons?: number;
}

/**
 * Resolves TMDB metadata (rating, year, runtime/seasons, genres) for a catalog
 * title. The catalog (Plex) response still drives playback — this only enriches
 * what we display.
 */
export const useTmdbMeta = (
  title: string | undefined,
  isTV: boolean,
  year?: string,
): TmdbMeta | undefined => {
  const key = `${isTV ? "tv" : "movie"}|${norm(title || "")}|${year || ""}`;

  const { data } = useQuery({
    queryKey: ["tmdb-meta", key],
    enabled: !!title,
    staleTime: 24 * 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 0,
    queryFn: async (): Promise<TmdbMeta | null> => {
      const res = (await searchMulti(title!)) as PageResult<Movie>;
      const wanted = isTV ? "tv" : "movie";
      const target = norm(title!);
      const scored = (res.results || [])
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
      if (!best || best.score < 4) return null;

      const id = String(best.r.id);
      const isSeries = (best.r.media_type || wanted) === "tv";
      let details: MovieDetails | null = null;
      try {
        details = isSeries ? await getTVDetails(id) : await getMovieDetails(id);
      } catch {
        details = null;
      }

      const vote = details?.vote_average ?? best.r.vote_average;
      const rt = details?.runtime;
      const date =
        details?.release_date || details?.first_air_date ||
        best.r.release_date || best.r.first_air_date || "";

      return {
        rating: vote ? vote.toFixed(1) : undefined,
        year: date.slice(0, 4) || undefined,
        runtime: rt ? `${Math.floor(rt / 60) ? `${Math.floor(rt / 60)}h ` : ""}${rt % 60}m` : undefined,
        seasons: details?.number_of_seasons,
        genres: (details?.genres || []).slice(0, 3).map((g) => g.name),
      };
    },
  });

  return data ?? undefined;
};
