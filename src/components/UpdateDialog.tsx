import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, X, RefreshCw, CheckCircle2 } from "lucide-react";
import {
  canCheckForNativeUpdates,
  checkForUpdate,
  downloadApk,
  installApk,
  isVersionSkipped,
  skipVersion,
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
        if (!forceOpen && isVersionSkipped(status.manifest.versionCode)) return;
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

  const close = () => {
    setOpen(false);
    onClose?.();
  };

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

  const handleSkip = () => {
    if (manifest && !manifest.mandatory) skipVersion(manifest.versionCode);
    close();
  };

  if (!open || !manifest) return null;

  const percent = Math.round(progress * 100);
  const mandatory = !!manifest.mandatory;

  return (
    <AnimatePresence>
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-black/70 flex items-end sm:items-center justify-center p-4"
        onClick={mandatory ? undefined : close}
      >
        <motion.div
          initial={{ y: 60, opacity: 0, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 60, opacity: 0 }}
          transition={{ type: "spring", damping: 26, stiffness: 300 }}
          className="page-surface w-full max-w-md bg-neutral-900/95 border border-white/10 rounded-[3px] shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="relative px-6 pt-6 pb-4">
            {!mandatory && phase !== "downloading" && (
              <button
                onClick={close}
                className="absolute top-4 right-4 h-8 w-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/70"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/30">
                <Download className="h-6 w-6 text-white" strokeWidth={2.4} />
              </div>
              <div>
                <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-primary/80">
                  Update Available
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
                  <div className="rounded-2xl bg-white/[0.03] border border-white/5 p-4 mb-4">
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
                  Downloads directly from iBlix. You may need to allow "Install unknown apps"
                  the first time.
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
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-primary/70 transition-all duration-200"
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
                  className="w-full py-3.5 rounded-2xl bg-primary text-white font-bold text-[15px] shadow-lg shadow-primary/25 active:scale-[0.98] transition"
                >
                  Update now
                </button>
                {!mandatory && (
                  <button
                    onClick={handleSkip}
                    className="w-full py-3 rounded-2xl bg-white/[0.04] text-white/70 font-semibold text-sm hover:bg-white/10"
                  >
                    Skip this version
                  </button>
                )}
              </>
            )}
            {phase === "ready" && (
              <button
                onClick={() => apkPath && installApk(apkPath)}
                className="w-full py-3.5 rounded-2xl bg-primary text-white font-bold text-[15px] shadow-lg shadow-primary/25 active:scale-[0.98] transition"
              >
                Install now
              </button>
            )}
            {phase === "error" && (
              <button
                onClick={handleUpdate}
                className="w-full py-3.5 rounded-2xl bg-primary text-white font-bold text-[15px] flex items-center justify-center gap-2"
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
