// Direct APK download source for the installable Android build.
const APK_OBJECT_URL =
  "https://fxmzwtpwileapdwksutx.supabase.co/storage/v1/object/public/app-updates/iblix-latest.apk";

export const APK_FILENAME = "iBlix-v4.0.apk";

/**
 * Download URL. The `?download=` param makes storage send
 * `Content-Disposition: attachment; filename="iBlix-v4.0.apk"` so browsers
 * save a real `.apk` (a blob download can end up renamed to `.zip`).
 */
export const APK_URL = `${APK_OBJECT_URL}?download=${encodeURIComponent(APK_FILENAME)}`;

// Approximate size used for download progress UI (~12 MB).
export const APK_SIZE_BYTES = 12 * 1024 * 1024;
