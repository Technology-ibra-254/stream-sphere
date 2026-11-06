import { useMemo } from "react";

type RuntimeWindow = Window & {
  Median?: unknown;
  ReactNativeWebView?: unknown;
};

type NavigatorWithDeviceInfo = Navigator & {
  standalone?: boolean;
  userAgentData?: { mobile?: boolean };
};

export const isMobileDevice = (
  userAgent = typeof navigator === "undefined" ? "" : navigator.userAgent,
  platform = typeof navigator === "undefined" ? "" : navigator.platform,
  maxTouchPoints = typeof navigator === "undefined" ? 0 : navigator.maxTouchPoints,
  userAgentDataMobile = (typeof navigator === "undefined"
    ? undefined
    : (navigator as NavigatorWithDeviceInfo).userAgentData?.mobile),
) => {
  if (userAgentDataMobile !== undefined) return userAgentDataMobile;
  if (/(android|iphone|ipod|ipad|mobile|windows phone)/i.test(userAgent)) return true;
  return /macintosh/i.test(userAgent) && /mac/i.test(platform) && maxTouchPoints > 1;
};

export const detectInstalledApp = () => {
  if (typeof window === "undefined") {
    return false;
  }

  const runtimeWindow = window as RuntimeWindow;
  const browserNavigator = window.navigator as NavigatorWithDeviceInfo;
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
