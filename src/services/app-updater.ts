/**
 * App Updater — self-hosted APK update flow for the native Android build.
 *
 * How it works
 * ------------
 * 1. On launch (and on demand from Settings), the app fetches a small manifest
 *    at MANIFEST_URL.
 * 2. It compares the manifest's `versionCode` with the installed app's
 *    `versionCode` (read from `@capacitor/app`).
 * 3. If newer, `UpdateChecker` shows a dialog with release notes.
 * 4. When the user taps "Update", the APK is downloaded to app cache using
 *    `@capacitor/filesystem`, then handed to Android's package installer via
 *    `@capacitor-community/file-opener`. Android then prompts the user to
 *    install (they may need to grant "Install unknown apps" the first time).
 *
 * Publishing new versions
 * -----------------------
 * - Bump `versionCode` (and `versionName`) in `android/app/build.gradle`.
 * - Build a signed APK with the SAME keystore as previous releases.
 * - Upload the APK to the `app-updates` storage bucket as `iblix-latest.apk`.
 * - Update `version.json` in the same bucket with the new versionCode and
 *   release notes.
 * - Existing installs pick it up on the next launch.
 */
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { FileOpener } from "@capacitor-community/file-opener";

export interface UpdateManifest {
  versionCode: number;
  versionName: string;
  apkUrl: string;
  mandatory?: boolean;
  minSupportedVersionCode?: number;
  releaseDate?: string;
  notes?: string[];
}

export interface UpdateStatus {
  hasUpdate: boolean;
  manifest?: UpdateManifest;
  currentVersionCode: number;
  currentVersionName: string;
}

const MANIFEST_URL =
  "https://fxmzwtpwileapdwksutx.supabase.co/storage/v1/object/public/app-updates/version.json";

const LAST_SKIPPED_KEY = "iblix_update_skipped_version";

/** Returns `true` only when running inside the Capacitor Android shell. */
export const canCheckForNativeUpdates = (): boolean => {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
};

/** Read current app version from Capacitor. */
const getCurrentVersion = async () => {
  const info = await App.getInfo();
  // `App.getInfo().build` is the numeric versionCode on Android.
  const versionCode = Number.parseInt(String(info.build ?? "0"), 10) || 0;
  return { versionCode, versionName: info.version ?? "0.0.0" };
};

/** Fetches the manifest and diffs against the installed app. */
export const checkForUpdate = async (): Promise<UpdateStatus> => {
  const current = await getCurrentVersion();
  const res = await fetch(`${MANIFEST_URL}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Manifest fetch failed: ${res.status}`);
  const manifest = (await res.json()) as UpdateManifest;
  const hasUpdate = manifest.versionCode > current.versionCode;
  return {
    hasUpdate,
    manifest: hasUpdate ? manifest : undefined,
    currentVersionCode: current.versionCode,
    currentVersionName: current.versionName,
  };
};

/** Whether the user previously tapped "Skip this version". */
export const isVersionSkipped = (versionCode: number): boolean => {
  try {
    const raw = localStorage.getItem(LAST_SKIPPED_KEY);
    return raw ? Number(raw) === versionCode : false;
  } catch {
    return false;
  }
};

export const skipVersion = (versionCode: number) => {
  try {
    localStorage.setItem(LAST_SKIPPED_KEY, String(versionCode));
  } catch {
    /* quota / private mode — accept skip loss */
  }
};

/**
 * Download the APK into app cache, streaming progress back to the UI.
 * Returns the on-device path we later hand to the installer.
 */
export const downloadApk = async (
  manifest: UpdateManifest,
  onProgress?: (fraction: number) => void,
): Promise<string> => {
  const res = await fetch(manifest.apkUrl);
  if (!res.ok || !res.body) throw new Error(`APK download failed: ${res.status}`);

  const total = Number(res.headers.get("Content-Length") ?? "0");
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.length;
      if (total > 0) onProgress?.(Math.min(1, received / total));
    }
  }
  onProgress?.(1);

  // Concatenate chunks then convert to base64 for Filesystem.writeFile.
  const buffer = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.length;
  }
  // Convert in slices to avoid maximum-argument-count issues on large payloads.
  let binary = "";
  const slice = 0x8000;
  for (let i = 0; i < buffer.length; i += slice) {
    binary += String.fromCharCode.apply(null, Array.from(buffer.subarray(i, i + slice)));
  }
  const base64 = btoa(binary);

  const fileName = `iblix-${manifest.versionCode}.apk`;
  await Filesystem.writeFile({
    path: fileName,
    data: base64,
    directory: Directory.Cache,
    recursive: true,
  });
  const uri = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
  return uri.uri;
};

/**
 * Hand the downloaded APK to Android's package installer. The user then sees
 * the standard "Install / Cancel" system dialog.
 */
export const installApk = async (localFileUri: string) => {
  await FileOpener.open({
    filePath: localFileUri,
    contentType: "application/vnd.android.package-archive",
  });
};
