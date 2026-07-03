import { Capacitor } from "@capacitor/core";

export async function createIBlixFolder(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  // Native filesystem creation happens via the native shell; skip in JS bundle
  // to avoid bundling an optional Capacitor plugin that may not be installed.
}
