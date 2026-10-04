import { useQuery } from "@tanstack/react-query";
import { findTmdbMatch, type TmdbMediaType } from "@/lib/tmdb";

const normalize = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export const useTmdbMatch = (
  title: string | undefined,
  mediaType: TmdbMediaType,
  year?: string,
) =>
  useQuery({
    queryKey: ["tmdb-match", mediaType, normalize(title || ""), year || ""],
    enabled: !!title,
    staleTime: 24 * 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 0,
    queryFn: () => findTmdbMatch(title!, mediaType, year),
  });