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
import { Capacitor } from "@capacitor/core";
import { downloadsManager, type DownloadItem } from "@/hooks/use-downloads";
import { getBlob, OFFLINE_IDB_PREFIX } from "@/services/offline-storage";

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

/**
 * Resolve a completed download to a URL the <video> element can play.
 * - Web: reads the persisted Blob from IndexedDB and returns an object URL.
 *   Caller is responsible for URL.revokeObjectURL when unmounting.
 * - Native: converts the file:// path to a WebView-safe URL via Capacitor.
 */
export async function resolveOfflineSrc(item: DownloadItem): Promise<string | null> {
  if (!item.localPath) return null;
  if (item.localPath.startsWith(OFFLINE_IDB_PREFIX)) {
    const blob = await getBlob(item.id);
    if (!blob) return null;
    return URL.createObjectURL(blob);
  }
  return Capacitor.convertFileSrc(item.localPath);
}

export async function resolveOfflineSubtitle(item: DownloadItem): Promise<string | null> {
  if (!item.subtitleBlobId) return null;
  const blob = await getBlob(item.subtitleBlobId);
  return blob ? URL.createObjectURL(blob) : null;
}
