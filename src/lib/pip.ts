import { Capacitor, registerPlugin } from "@capacitor/core";

interface PipPluginApi {
  enter(): Promise<void>;
  exit(): Promise<void>;
  isSupported(): Promise<{ supported: boolean }>;
  addListener(
    eventName: "pipModeChange",
    listener: (e: { active: boolean }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const Pip = registerPlugin<PipPluginApi>("PipPlugin");

export type { PipPluginApi };

/**
 * Native Picture-in-Picture for the Android WebView.
 *
 * Android's WebView has NO HTML5 requestPictureInPicture() API, so web-only
 * PiP silently fails on the installed app. This drives Android's native PiP
 * instead. On the web / iOS it returns false so callers can fall back to the
 * HTML5 API.
 */
export async function nativePipSupported(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const { supported } = await Pip.isSupported();
    return supported;
  } catch {
    return false;
  }
}

export async function enterNativePip(): Promise<boolean> {
  if (!(await nativePipSupported())) return false;
  try {
    await Pip.enter();
    return true;
  } catch {
    return false;
  }
}

export async function exitNativePip(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Pip.exit();
  } catch {
    /* ignore */
  }
}

/**
 * Subscribe to Android PiP mode changes. Returns an unsubscribe function.
 * On non-native platforms returns a no-op.
 */
export function watchNativePip(
  cb: (active: boolean) => void
): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};
  let handle: { remove: () => Promise<void> } | undefined;
  Pip.addListener("pipModeChange", (e) => cb(e.active)).then(
    (h) => (handle = h),
    () => {}
  );
  return () => {
    if (handle) handle.remove();
  };
}
