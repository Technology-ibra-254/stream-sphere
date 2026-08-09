import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { App as CapacitorApp } from "@capacitor/app";
import { Dialog } from "@capacitor/dialog";
import { Capacitor } from "@capacitor/core";

/**
 * Global Android back-button handler.
 *
 * Lives inside <BrowserRouter> so it works on every page, not just the
 * homepage. Pressing back:
 *   - navigates back through the app's history when a sub-page is open, and
 *   - shows the "Exit iBlix?" confirmation at the app root.
 *
 * Renders nothing — it only registers the native listener on Android.
 */
export default function BackButtonHandler() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const ROOT = ["/", "/index", ""];
    let listener: { remove: () => Promise<void> } | undefined;

    const setup = async () => {
      const handle = await CapacitorApp.addListener(
        "backButton",
        async () => {
          // Always let the system gesture take over inside PiP.
          if (document.body.classList.contains("iblix-pip-active")) {
            return;
          }

          const isRoot = ROOT.includes(location.pathname);

          // Try to go back through router history first.
          if (window.history.length > 1 && !isRoot) {
            navigate(-1);
            return;
          }

          if (isRoot) {
            const { value } = await Dialog.confirm({
              title: "Exit iBlix",
              message: "Are you sure you want to exit the app?",
              okButtonTitle: "Exit",
              cancelButtonTitle: "Cancel",
            });
            if (value) await CapacitorApp.exitApp();
            return;
          }

          // Last resort — not on root but no history to go back to.
          navigate("/");
        }
      );
      listener = handle;
    };

    void setup();
    return () => {
      if (listener) void listener.remove();
    };
  }, [location.pathname, navigate]);

  return null;
}
