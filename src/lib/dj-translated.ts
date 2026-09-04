/**
 * Swahili DJ-translated titles.
 *
 * This list is owner-curated: each entry points at a video you host or are
 * licensed to distribute. Nothing here is fetched from the catalog source.
 *
 * To add a title, append an object to DJ_TITLES below. For a series, fill
 * `episodes` instead of `videoUrl`.
 */

export interface DjEpisode {
  /** Episode label, e.g. "Episode 1". */
  label: string;
  videoUrl: string;
  /** Optional direct download link; defaults to videoUrl. */
  downloadUrl?: string;
}

export interface DjTitle {
  id: string;
  title: string;
  /** Translator / narrator credit, e.g. "DJ Afro". */
  dj: string;
  /** Poster image URL (portrait 2:3 works best). */
  poster?: string;
  year?: string;
  kind: "movie" | "series";
  description?: string;
  /** Movie playback link. */
  videoUrl?: string;
  downloadUrl?: string;
  /** Series episodes. */
  episodes?: DjEpisode[];
}

export const DJ_TITLES: DjTitle[] = [];

export const getDjTitle = (id: string) => DJ_TITLES.find((t) => t.id === id);
