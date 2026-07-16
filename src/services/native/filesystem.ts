import { Filesystem, Directory } from "@capacitor/filesystem";

export const IBLIX_FOLDER = "iBlix Movie Streams";

export async function createIBlixFolder() {
  try {
    await Filesystem.mkdir({
      path: IBLIX_FOLDER,
      directory: Directory.Documents,
      recursive: true,
    });

    console.log("✅ iBlix Movie Streams folder is ready.");
  } catch (error) {
    console.error("Failed to create folder:", error);
  }
}

export async function folderExists() {
  try {
    await Filesystem.readdir({
      path: IBLIX_FOLDER,
      directory: Directory.Documents,
    });

    return true;
  } catch {
    return false;
  }
}