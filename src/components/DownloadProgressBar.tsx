import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Loader2, Pause, Play, X } from "lucide-react";
import { downloadsManager, formatBytes, useDownloads } from "@/hooks/use-downloads";

/**
 * Persistent, app-wide download progress bar. Downloads run from a
 * module-level manager, so this bar keeps reporting the queue no matter which
 * page the user navigates to. Tapping it opens the Downloads library.
 */
const DownloadProgressBar = () => {
  const navigate = useNavigate();
  const items = useDownloads();

  const active = items.filter(
    (d) => d.status === "downloading" || d.status === "queued" || d.status === "paused",
  );
  if (active.length === 0) return null;

  const current =
    active.find((d) => d.status === "downloading") ??
    active.find((d) => d.status === "queued") ??
    active[0];

  const totalPct = Math.round(
    active.reduce((sum, d) => sum + (d.progress || 0), 0) / active.length,
  );
  const queued = active.length - 1;
  const paused = current.status === "paused";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        className="fixed inset-x-0 bottom-[72px] z-[60] px-3 md:bottom-4 md:left-auto md:right-4 md:w-[380px] md:px-0"
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => navigate("/downloads")}
          onKeyDown={(e) => e.key === "Enter" && navigate("/downloads")}
          className="cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/95 shadow-2xl backdrop-blur-xl"
        >
          <div className="flex items-center gap-3 px-3.5 py-2.5">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
              {paused ? (
                <Download className="h-4 w-4" />
              ) : (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-extrabold leading-tight text-white">
                {current.title}
                {current.type === "tv" && current.season
                  ? ` · S${current.season} E${current.episode}`
                  : ""}
              </p>
              <p className="text-[11px] font-semibold text-neutral-400">
                {paused ? "Paused" : `${totalPct}%`}
                {current.total > 0 && !paused
                  ? ` · ${formatBytes(current.received)} / ${formatBytes(current.total)}`
                  : ""}
                {queued > 0 ? ` · ${queued} in queue` : ""}
              </p>
            </div>

            <button
              type="button"
              aria-label={paused ? "Resume download" : "Pause download"}
              onClick={(e) => {
                e.stopPropagation();
                if (paused) downloadsManager.resume(current.id);
                else downloadsManager.pause(current.id);
              }}
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>

            <button
              type="button"
              aria-label="Cancel download"
              onClick={(e) => {
                e.stopPropagation();
                downloadsManager.remove(current.id);
              }}
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="h-1 w-full bg-white/10">
            <motion.div
              className="h-full bg-primary"
              animate={{ width: `${totalPct}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default DownloadProgressBar;
