import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { IBLIX_FOLDER } from "./filesystem";

export interface NativeDownload {
  id: string;
  title: string;
  url: string;
  filename: string;
  quality: number;
}

export async function saveDownload(
  movie: NativeDownload,
  base64Data: string
) {
  const path = `${IBLIX_FOLDER}/${movie.filename}`;

  await Filesystem.writeFile({
    path,
    data: base64Data,
    directory: Directory.Documents,
  });

  return path;
}

export async function deleteDownload(filename: string) {
  await Filesystem.deleteFile({
    path: `${IBLIX_FOLDER}/${filename}`,
    directory: Directory.Documents,
  });
}

export async function listDownloads() {
  return Filesystem.readdir({
    path: IBLIX_FOLDER,
    directory: Directory.Documents,
  });
}