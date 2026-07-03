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

export function getOfflineMovie(tmdbId: number) {
  const item = downloadsManager
    .list()
    .find(
      (d) =>
        d.tmdbId === tmdbId &&
        d.status === "done" &&
        d.localPath
    );

  return item ?? null;
}
