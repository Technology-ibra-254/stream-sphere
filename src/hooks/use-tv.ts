import { useEffect, useState } from "react";

declare global {
  interface Window {
    __IBLIX_TV__?: boolean;
  }
}

let cached: boolean | null = null;

export function detectTv(): boolean {
  if (cached !== null) return cached;
  if (typeof window === "undefined") return false;

  if (window.__IBLIX_TV__ === true) {
    cached = true;
    return true;
  }

  const ua = navigator.userAgent || "";
  const tvUa = /Android TV|GoogleTV|SMART-TV|SmartTV|BRAVIA|AFT[A-Z0-9]|Web0S|Tizen|HbbTV/i.test(ua);
  if (tvUa) {
    cached = true;
    return true;
  }

  const isAndroid = /Android/i.test(ua) && !/Mobile/i.test(ua);
  const largeScreen = window.innerWidth >= 1280;
  const noTouch =
    typeof window.matchMedia === "function" &&
    !window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  if (isAndroid && noTouch && largeScreen) {
    cached = true;
    return true;
  }

  cached = false;
  return false;
}

export function useTv(): boolean {
  const [isTv, setIsTv] = useState<boolean>(() => detectTv());

  useEffect(() => {
    if (!isTv && typeof window !== "undefined" && window.__IBLIX_TV__ === true) {
      cached = true;
      setIsTv(true);
    }
  }, [isTv]);

  return isTv;
}
