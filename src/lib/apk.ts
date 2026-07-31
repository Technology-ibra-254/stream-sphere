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

// Actual size of the hosted build (~12.6 MB) used for progress UI.
export const APK_SIZE_BYTES = 12_638_029;

/**
 * Trigger a real .apk download. Uses a plain anchor with `download` so the
 * browser streams the file straight from storage with the correct
 * `application/vnd.android.package-archive` content type.
 */
export const downloadApk = () => {
  const a = document.createElement("a");
  a.href = APK_URL;
  a.download = APK_FILENAME;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
};
