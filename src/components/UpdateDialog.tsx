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

const UpdateDialog = ({ forceOpen, initialManifest }: Props) => {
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
        key="update-fullscreen"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="page-surface fixed inset-0 z-[300] flex flex-col bg-black text-white overflow-y-auto"
      >
        {/* Cinematic red wash */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(90% 65% at 10% 105%, hsl(357 74% 48% / 0.75) 0%, hsl(357 74% 34% / 0.4) 28%, transparent 70%)",
          }}
        />

        <div className="relative flex-1 flex flex-col px-6 pt-14 pb-10 safe-bottom max-w-md w-full mx-auto">
          <img
            src="/iblix-app-logo.jpg"
            alt="iBlix"
            className="h-20 w-20 rounded-[6px] object-cover ring-1 ring-white/15 shadow-2xl"
          />

          <p className="mt-7 text-[11px] font-black uppercase tracking-[0.42em] text-primary">
            Required Update
          </p>
          <h1 className="mt-2 text-[30px] leading-[1.08] font-black tracking-tight">
            iBlix {manifest.versionName} is here
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed font-medium text-white/60">
            This update is required to keep streaming on iBlix. Install it now to
            continue watching without interruption.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <Fact label="Version" value={manifest.versionName} />
            <Fact label="Build" value={`#${manifest.versionCode}`} />
            {manifest.releaseDate && (
              <Fact label="Released" value={manifest.releaseDate} />
            )}
            <Fact label="Status" value="Mandatory" />
          </div>

          {manifest.notes && manifest.notes.length > 0 && (
            <div className="mt-6 border-y border-white/10 py-5">
              <p className="text-[11px] font-black uppercase tracking-[0.3em] text-white/40 mb-3">
                What's new
              </p>
              <ul className="space-y-2">
                {manifest.notes.map((n, i) => (
                  <li key={i} className="text-[14.5px] leading-snug text-white/85">
                    {n}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex-1" />

          <div className="mt-8 space-y-4">
            {phase === "downloading" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white/80">
                    Downloading update…
                  </span>
                  <span className="text-sm font-bold tabular-nums text-primary">
                    {percent}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden bg-white/10">
                  <div
                    className="h-full bg-primary transition-all duration-200"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <p className="text-xs text-white/40">
                  Keep this screen open until the download finishes.
                </p>
              </div>
            )}

            {phase === "ready" && (
              <div className="space-y-2 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
                <p className="text-sm font-semibold text-white">
                  Download complete. Follow the system prompt to install.
                </p>
              </div>
            )}

            {phase === "error" && (
              <div>
                <p className="text-sm font-bold text-primary">Update failed</p>
                <p className="text-xs text-white/50">{error}</p>
              </div>
            )}

            {phase === "prompt" && (
              <button
                onClick={handleUpdate}
                className="w-full rounded-[3px] bg-primary py-4 text-[15px] font-black tracking-tight text-white"
              >
                Update now
              </button>
            )}
            {phase === "ready" && (
              <button
                onClick={() => apkPath && installApk(apkPath)}
                className="w-full rounded-[3px] bg-primary py-4 text-[15px] font-black tracking-tight text-white"
              >
                Install now
              </button>
            )}
            {phase === "error" && (
              <button
                onClick={handleUpdate}
                className="flex w-full items-center justify-center gap-2 rounded-[3px] bg-primary py-4 text-[15px] font-black tracking-tight text-white"
              >
                <RefreshCw className="h-4 w-4" /> Try again
              </button>
            )}

            <p className="text-center text-[11px] font-semibold uppercase tracking-[0.24em] text-white/30">
              Update required to continue
            </p>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="border border-white/10 bg-white/[0.03] rounded-[3px] px-3 py-2.5">
    <p className="text-[10px] font-black uppercase tracking-[0.22em] text-white/35">
      {label}
    </p>
    <p className="mt-0.5 text-[13.5px] font-bold text-white truncate">{value}</p>
  </div>
);

export default UpdateDialog;
