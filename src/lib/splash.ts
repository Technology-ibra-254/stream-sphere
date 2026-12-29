import { useSyncExternalStore } from "react";
import { detectInstalledApp } from "@/hooks/use-installed-app";

const SPLASH_SHOWN_KEY = "iblix_splash_shown";
const listeners = new Set<() => void>();
let pending = detectInstalledApp() && !sessionStorage.getItem(SPLASH_SHOWN_KEY);

export const finishSplash = () => {
  pending = false;
  sessionStorage.setItem(SPLASH_SHOWN_KEY, "true");
  listeners.forEach((notify) => notify());
};

export const useSplashPending = () =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => pending,
  );
