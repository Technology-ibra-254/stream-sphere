import { registerPlugin } from "@capacitor/core";

interface OfflinePlugin {
  movieExists(options: {
    filename: string;
  }): Promise<{
    exists: boolean;
    path: string;
    webPath: string;
  }>;
}

const Offline =
  registerPlugin<OfflinePlugin>("OfflinePlugin");

export default Offline;
import { downloadsManager } from "@/hooks/use-downloads";

/**
 * Find a completed offline download for a given TMDB id.
 * For TV, optionally match a specific season/episode; falls back to any
 * completed download for the show when s/e is omitted or no exact match exists.
 */
export function getOfflineMovie(tmdbId: number, season?: number, episode?: number) {
  const all = downloadsManager
    .list()
    .filter((d) => d.tmdbId === tmdbId && d.status === "done" && d.localPath);

  if (season !== undefined && episode !== undefined) {
    const exact = all.find((d) => d.season === season && d.episode === episode);
    if (exact) return exact;
  }
  return all[0] ?? null;
}
