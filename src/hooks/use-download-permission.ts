import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSubscription } from "./use-subscription";
import { detectInstalledApp, isMobileDevice } from "./use-installed-app";

/**
 * Gate download actions.
 *
 * Mobile browsers must use the installed app. Desktop browsers can download
 * directly, with the same subscription entitlement required in either case.
 */
export const useDownloadPermission = () => {
  const { role, coinPassActive, loading } = useSubscription();
  const navigate = useNavigate();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [appDialogOpen, setAppDialogOpen] = useState(false);

  const requestDownload = useCallback(
    (onAllowed: () => void) => {
      if (loading) return;
      const installedApp = detectInstalledApp();
      if (!installedApp && isMobileDevice()) {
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
    canDownload:
      (role === "premium" || coinPassActive) &&
      (detectInstalledApp() || !isMobileDevice()),
    requestDownload,
    dialogOpen,
    closeDialog: () => setDialogOpen(false),
    appDialogOpen,
    closeAppDialog: () => setAppDialogOpen(false),
  };
};
