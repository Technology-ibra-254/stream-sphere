import type { Movie } from "@/lib/tmdb";

export const hasSpotlightArtwork = (
  item: Pick<Movie, "backdrop_path" | "poster_path">,
) => Boolean(item.backdrop_path || item.poster_path);

export function interleaveFilmsAndShows<T extends { detailPath: string; type: number }>(
  films: T[],
  shows: T[],
): T[] {
  const mixed: T[] = [];
  const seen = new Set<string>();

  for (let index = 0; index < Math.max(films.length, shows.length); index += 1) {
    for (const item of [films[index], shows[index]]) {
      if (!item) continue;
      const key = `${item.type}:${item.detailPath}`;
      if (seen.has(key)) continue;
      mixed.push(item);
      seen.add(key);
    }
  }

  return mixed;
}
