import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSubscription } from "./use-subscription";
import { detectInstalledApp } from "./use-installed-app";

/**
 * Gate download actions.
 *
 * Browser mode (not installed): ALWAYS blocked — redirect to the app page.
 * Downloads are an app-only feature regardless of role.
 * Installed app:
 *   - Guest → redirect to sign-in.
 *   - Registered non-premium → redirect to /premium.
 *   - Premium → run the download.
 */
export const useDownloadPermission = () => {
  const { role, coinPassActive, loading } = useSubscription();
  const navigate = useNavigate();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [appDialogOpen, setAppDialogOpen] = useState(false);

  const requestDownload = useCallback(
    (onAllowed: () => void) => {
      if (loading) return;
      if (!detectInstalledApp()) {
        navigate("/get-app");
        return;
      }
      if (role === "premium" || coinPassActive) {
        onAllowed();
        return;
      }
      if (role === "guest") {
        navigate("/profile?view=signin");
        return;
      }

      navigate("/premium");
    },
    [role, coinPassActive, loading, navigate],
  );

  return {
    role,
    canDownload: (role === "premium" || coinPassActive) && detectInstalledApp(),
    requestDownload,
    dialogOpen,
    closeDialog: () => setDialogOpen(false),
    appDialogOpen,
    closeAppDialog: () => setAppDialogOpen(false),
  };
};
