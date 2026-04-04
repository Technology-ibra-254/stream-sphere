import { detectInstalledApp } from "@/hooks/use-installed-app";

/**
 * Opens a URL safely — uses window.location.href inside installed apps
 * (to avoid pop-up blocked banners) and window.open on the website.
 */
export const openUrl = (url: string) => {
  if (detectInstalledApp()) {
    window.location.href = url;
  } else {
    window.open(url, "_blank");
  }
};
