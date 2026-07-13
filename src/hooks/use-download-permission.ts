import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSubscription } from "./use-subscription";

/**
 * Gate download actions by user role.
 *
 * - Guest → surface a "Premium members only" dialog (caller renders it via `dialogOpen`).
 * - Registered but not premium → redirect to `/premium`.
 * - Premium → invokes the callback so the existing downloader runs untouched.
 */
export const useDownloadPermission = () => {
  const { role, loading } = useSubscription();
  const navigate = useNavigate();
  const [dialogOpen, setDialogOpen] = useState(false);

  const requestDownload = useCallback(
    (onAllowed: () => void) => {
      if (loading) return;
      if (role === "premium") {
        onAllowed();
        return;
      }
      if (role === "guest") {
        setDialogOpen(true);
        return;
      }
      // registered but not premium
      navigate("/premium");
    },
    [role, loading, navigate],
  );

  return {
    role,
    canDownload: role === "premium",
    requestDownload,
    dialogOpen,
    closeDialog: () => setDialogOpen(false),
  };
};
