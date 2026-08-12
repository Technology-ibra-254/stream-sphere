import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RefreshCw, CheckCircle2 } from "lucide-react";
import {
  canCheckForNativeUpdates,
  checkForUpdate,
  downloadApk,
  installApk,
  type UpdateManifest,
} from "@/services/app-updater";
import { toast } from "sonner";
import { userErrorMessage } from "@/lib/user-error";

interface Props {
  /** When true, always show the dialog (used by the "Check for updates" button). */
  forceOpen?: boolean;
  /** Passed manifest — if provided, skip the initial fetch. */
  initialManifest?: UpdateManifest;
  onClose?: () => void;
}

type Phase = "prompt" | "downloading" | "ready" | "error";

const UpdateDialog = ({ forceOpen, initialManifest, onClose }: Props) => {
  const [manifest, setManifest] = useState<UpdateManifest | undefined>(initialManifest);
  const [open, setOpen] = useState(!!(forceOpen && initialManifest));
  const [phase, setPhase] = useState<Phase>("prompt");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string>("");
  const [apkPath, setApkPath] = useState<string>("");

  // Auto-check on mount when we're not being handed a manifest directly.
  useEffect(() => {
    if (initialManifest) {
      setManifest(initialManifest);
      setOpen(true);
      return;
    }
    if (!canCheckForNativeUpdates()) return;
    let cancelled = false;
    (async () => {
      try {
        const status = await checkForUpdate();
        if (cancelled || !status.hasUpdate || !status.manifest) return;
        setManifest(status.manifest);
        setOpen(true);
      } catch (err) {
        // Silent on startup — a network hiccup shouldn't nag the user.
        console.warn("[UpdateChecker]", err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [forceOpen, initialManifest]);

  const handleUpdate = async () => {
    if (!manifest) return;
    setPhase("downloading");
    setProgress(0);
    setError("");
    try {
      const path = await downloadApk(manifest, (frac) => setProgress(frac));
      setApkPath(path);
      setPhase("ready");
      await installApk(path);
    } catch (err) {
      console.error("[UpdateDialog] update failed", err);
      setError(userErrorMessage(err));
      setPhase("error");
      toast.error(userErrorMessage(err));
    }
  };

  if (!open || !manifest) return null;

  const percent = Math.round(progress * 100);
  return (
    <AnimatePresence>
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-end justify-center bg-black/90 p-0 sm:items-center sm:p-4"
      >
        <motion.div
          initial={{ y: 60, opacity: 0, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 60, opacity: 0 }}
          transition={{ type: "spring", damping: 26, stiffness: 300 }}
          className="page-surface w-full max-w-md overflow-hidden rounded-t-[3px] border border-white/10 bg-neutral-950 shadow-2xl sm:rounded-[3px]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="relative px-6 pt-6 pb-4">
            <div className="flex items-center gap-3">
              <img src="/iblix-app-logo.jpg" alt="iBlix app" className="h-14 w-14 shrink-0 rounded-[3px] object-cover ring-1 ring-white/15" />
              <div>
                <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-primary/80">
                  Required Update
                </p>
                <h2 className="text-lg font-extrabold text-white tracking-tight">
                  iBlix v{manifest.versionName}
                </h2>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="px-6 pb-2">
            {phase === "prompt" && (
              <>
                {manifest.notes && manifest.notes.length > 0 && (
                  <div className="mb-4 border-y border-white/10 py-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/40 mb-2">
                      What's new
                    </p>
                    <ul className="space-y-1.5">
                      {manifest.notes.map((n, i) => (
                        <li key={i} className="text-sm text-white/85 leading-snug">
                          • {n}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className="text-xs text-white/50 mb-4">
                  Update iBlix to keep streaming. Keep this screen open until the download completes.
                </p>
              </>
            )}

            {phase === "downloading" && (
              <div className="py-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/80 font-semibold">
                    Downloading update…
                  </span>
                  <span className="text-sm text-primary font-bold tabular-nums">
                    {percent}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden bg-white/10">
                  <div
                    className="h-full bg-primary transition-all duration-200"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <p className="text-xs text-white/40">Keep the app open until this finishes.</p>
              </div>
            )}

            {phase === "ready" && (
              <div className="py-6 text-center space-y-2">
                <CheckCircle2 className="h-10 w-10 text-primary mx-auto" />
                <p className="text-sm font-semibold text-white">
                  Downloaded. Follow the system prompt to install.
                </p>
                <p className="text-xs text-white/50">
                  If the installer didn't open, tap "Install now" below.
                </p>
              </div>
            )}

            {phase === "error" && (
              <div className="py-4">
                <p className="text-sm text-red-400 font-semibold mb-1">Update failed</p>
                <p className="text-xs text-white/50">{error}</p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="px-6 pb-6 pt-2 flex flex-col gap-2">
            {phase === "prompt" && (
              <>
                <button
                  onClick={handleUpdate}
                  className="w-full rounded-[3px] bg-primary py-3.5 text-[15px] font-bold text-white"
                >
                  Update now
                </button>
              </>
            )}
            {phase === "ready" && (
              <button
                onClick={() => apkPath && installApk(apkPath)}
                className="w-full rounded-[3px] bg-primary py-3.5 text-[15px] font-bold text-white"
              >
                Install now
              </button>
            )}
            {phase === "error" && (
              <button
                onClick={handleUpdate}
                className="flex w-full items-center justify-center gap-2 rounded-[3px] bg-primary py-3.5 text-[15px] font-bold text-white"
              >
                <RefreshCw className="h-4 w-4" /> Try again
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default UpdateDialog;
