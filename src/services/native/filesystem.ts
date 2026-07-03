import { Capacitor } from "@capacitor/core";

export async function createIBlixFolder(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const { Filesystem, Directory } = await import(/* @vite-ignore */ "@capacitor/filesystem" as any);
    await Filesystem.mkdir({
      path: "iBlix Movie Streams",
      directory: Directory.Documents,
      recursive: true,
    });
  } catch (err: any) {
    if (!String(err?.message || "").toLowerCase().includes("exist")) {
      console.warn("createIBlixFolder:", err);
    }
  }
}
