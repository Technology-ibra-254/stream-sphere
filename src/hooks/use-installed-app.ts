import { useMemo } from "react";

type StandaloneNavigator = Navigator & {
  standalone?: boolean;
};

type RuntimeWindow = Window & {
  Median?: unknown;
  ReactNativeWebView?: unknown;
};

export const detectInstalledApp = () => {
  if (typeof window === "undefined") {
    return false;
  }

  const runtimeWindow = window as RuntimeWindow;
  const browserNavigator = window.navigator as StandaloneNavigator;
  const userAgent = browserNavigator.userAgent ?? "";
  const referrer = document.referrer ?? "";

  const isStandaloneDisplayMode = [
    "(display-mode: standalone)",
    "(display-mode: fullscreen)",
    "(display-mode: minimal-ui)",
  ].some((query) => window.matchMedia(query).matches);

  const isIosStandalone = browserNavigator.standalone === true;
  const isTrustedWebActivity = referrer.startsWith("android-app://");
  const isMedianShell =
    typeof runtimeWindow.Median !== "undefined" || /\bmedian\b/i.test(userAgent);
  const isReactNativeShell =
    typeof runtimeWindow.ReactNativeWebView !== "undefined";
  const isAndroidWebView = /; wv\)|\bwv\b|webview/i.test(userAgent);
  const isIosWebView =
    /iPad|iPhone|iPod/i.test(userAgent) &&
    /AppleWebKit/i.test(userAgent) &&
    !/Safari/i.test(userAgent);

  return (
    isStandaloneDisplayMode ||
    isIosStandalone ||
    isTrustedWebActivity ||
    isMedianShell ||
    isReactNativeShell ||
    isAndroidWebView ||
    isIosWebView
  );
};

export const useInstalledApp = () => useMemo(() => detectInstalledApp(), []);
