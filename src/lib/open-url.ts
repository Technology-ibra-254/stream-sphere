import { detectInstalledApp } from "@/hooks/use-installed-app";

/**
 * Opens a URL safely.
 * - Inside installed apps: delegates to the in-app browser callback if provided,
 *   falls back to window.location.href.
 * - On the website: uses window.open.
 */

let _inAppBrowserOpen: ((url: string) => void) | null = null;

export const registerInAppBrowser = (fn: (url: string) => void) => {
  _inAppBrowserOpen = fn;
};

export const unregisterInAppBrowser = () => {
  _inAppBrowserOpen = null;
};

export const openUrl = (url: string) => {
  if (detectInstalledApp()) {
    if (_inAppBrowserOpen) {
      _inAppBrowserOpen(url);
    } else {
      window.location.href = url;
    }
  } else {
    window.open(url, "_blank");
  }
};
