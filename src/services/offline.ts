import { Capacitor } from "@capacitor/core";

export async function getOfflineMoviePath(
  id: string,
  quality: number
): Promise<string | null> {

  if (!Capacitor.isNativePlatform()) {
    return null;
  }

  // Native implementation comes next.
  return null;
}
