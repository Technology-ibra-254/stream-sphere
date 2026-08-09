import { Capacitor, registerPlugin } from "@capacitor/core";

interface ImmersivePluginApi {
  enter(): Promise<void>;
  exit(): Promise<void>;
}

const Immersive = registerPlugin<ImmersivePluginApi>("ImmersivePlugin");

/**
 * Hide the Android status / navigation bars so fullscreen video and PiP
 * overlays cover the whole display (notch and gesture-bar areas included).
 * No-op on the web, where the browser handles fullscreen chrome itself.
 */
export async function enterImmersive(): Promise<void> {
  document.body.classList.add("iblix-immersive");
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Immersive.enter();
  } catch {
    /* plugin unavailable on older builds — ignore */
  }
}

export async function exitImmersive(): Promise<void> {
  document.body.classList.remove("iblix-immersive");
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Immersive.exit();
  } catch {
    /* ignore */
  }
}
