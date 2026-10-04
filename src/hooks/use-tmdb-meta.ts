import { useQuery } from "@tanstack/react-query";
import {
  getMovieDetails,
  getTVDetails,
  type MovieDetails,
} from "@/lib/tmdb";
import { useTmdbMatch } from "@/hooks/use-tmdb-match";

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
  const match = useTmdbMatch(title, isTV ? "tv" : "movie", year).data;

  const { data } = useQuery({
    queryKey: ["tmdb-meta", key, match?.id],
    enabled: !!match?.id,
    staleTime: 24 * 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 0,
    queryFn: async (): Promise<TmdbMeta | null> => {
      const id = String(match.id);
      let details: MovieDetails | null = null;
      try {
        details = isTV ? await getTVDetails(id) : await getMovieDetails(id);
      } catch {
        details = null;
      }

      const vote = details?.vote_average ?? match.vote_average;
      const rt = details?.runtime;
      const date =
        details?.release_date || details?.first_air_date ||
        match.release_date || match.first_air_date || "";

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
