import apkAsset from "@/assets/iBlixV4.0.apk.asset.json";

/**
 * Custom domains (e.g. iblix.app on Vercel) do NOT proxy the `/__l5e/`
 * asset paths served by the Lovable CDN. Using the relative URL there
 * returns a tiny HTML redirect (~80 bytes) instead of the 12 MB APK,
 * which is why users saw a "0.08 KB" download.
 *
 * We always resolve the APK to its absolute lovableproject.com URL so it
 * downloads correctly from any origin (custom domain, preview, PWA).
 */
const LOVABLE_CDN_ORIGIN =
  "https://18621b0d-1ba6-47b3-87a5-ba21a5408eff.lovableproject.com";

export const APK_URL = apkAsset.url.startsWith("http")
  ? apkAsset.url
  : `${LOVABLE_CDN_ORIGIN}${apkAsset.url}`;

export const APK_FILENAME = "iBlix-v4.0.apk";
export const APK_SIZE_BYTES = apkAsset.size;
