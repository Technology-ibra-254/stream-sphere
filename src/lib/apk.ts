// The Android build is now distributed exclusively through the iBK Store.
export const APK_STORE_URL = "https://ibkdigitaltech.com/store/iblix";

export const APK_FILENAME = "iBlix-v4.0.apk";

/** Kept for legacy imports — always points at the store page. */
export const APK_URL = APK_STORE_URL;

// Approximate size of the hosted build, used for informational UI only.
export const APK_SIZE_BYTES = 12_638_029;

/**
 * Send the user to the iBK Store page instead of downloading an APK directly.
 */
export const downloadApk = () => {
  window.open(APK_STORE_URL, "_blank", "noopener,noreferrer");
};
