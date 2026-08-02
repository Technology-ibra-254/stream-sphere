import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSubscription } from "./use-subscription";
import { detectInstalledApp } from "./use-installed-app";

/**
 * Gate download actions.
 *
 * Browser mode (not installed): ALWAYS blocked — surface an "install the
 * app" dialog. Downloads are an app‑only feature regardless of role.
 * Installed app:
 *   - Guest → "Premium members only" dialog.
 *   - Registered non-premium → redirect to /premium.
 *   - Premium → run the download.
 */
export const useDownloadPermission = () => {
  const { role, loading } = useSubscription();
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
      if (role === "premium") {
        onAllowed();
        return;
      }
      if (role === "guest") {
        navigate("/profile?view=signup");
        return;
      }

      navigate("/premium");
    },
    [role, loading, navigate],
  );

  return {
    role,
    canDownload: role === "premium" && detectInstalledApp(),
    requestDownload,
    dialogOpen,
    closeDialog: () => setDialogOpen(false),
    appDialogOpen,
    closeAppDialog: () => setAppDialogOpen(false),
  };
};
