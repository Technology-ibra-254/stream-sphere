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
