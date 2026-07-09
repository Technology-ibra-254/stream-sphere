import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Download,
  Trash2,
  Play,
  Pause,
  MoreVertical,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  X,
} from "lucide-react";
const logoMark = { url: "/iblix-logo-mark.jpg" };
import { useNavigate } from "react-router-dom";

import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";

import {
  downloadsManager,
  useDownloads,
  useStorageEstimate,
  formatBytes,
  type DownloadItem,
} from "@/hooks/use-downloads";
import { getSavedProgress } from "@/hooks/use-watchlist";

const statusLabel: Record<string, string> = {
  downloading: "Downloading",
  queued: "Queued",
  paused: "Paused",
  done: "Downloaded",
  error: "Failed",
};

const Downloads = () => {
  const navigate = useNavigate();
  const items = useDownloads();
  const { info, refresh } = useStorageEstimate();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DownloadItem | null>(null);

  useEffect(() => {
    refresh();
  }, [items, refresh]);

  const totalUsedByDownloads = useMemo(
    () => items.reduce((sum, item) => sum + (item.received || 0), 0),
    [items]
  );

  const inProgress = items.filter((d) => d.status !== "done");
  const completed = items.filter((d) => d.status === "done");

  const playMovie = (item: DownloadItem) => {
    if (!item.localPath || !item.tmdbId) return;
    // Route through the iBlix VideoPlayer — it auto-detects the offline copy
    // via getOfflineMovie(tmdbId, s?, e?) and plays the local file.
    if (item.type === "tv") {
      const s = item.season ?? 1;
      const e = item.episode ?? 1;
      navigate(`/watch/tv/${item.tmdbId}?s=${s}&e=${e}`);
    } else {
      navigate(`/watch/movie/${item.tmdbId}`);
    }
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    downloadsManager.remove(pendingDelete.id);
    setPendingDelete(null);
    setOpenMenu(null);
  };

  const cancelDelete = () => {
    setPendingDelete(null);
  };

  const usagePct = info ? Math.min(100, (info.usage / (info.quota || 1)) * 100) : 0;
  const downloadsPct = info
    ? Math.min(100, (totalUsedByDownloads / (info.quota || 1)) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-neutral-800 text-white">

      <Navbar />

      <div className="pt-20 pb-32 px-4 sm:px-6 max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Downloads</h1>
            <p className="text-xs text-neutral-400 mt-1">
              {items.length === 0
                ? "Nothing yet"
                : `${completed.length} ready • ${inProgress.length} in progress`}
            </p>
          </div>
          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center shadow-lg shadow-red-900/40">
            <Download className="h-5 w-5" />
          </div>
        </div>

        {/* Smart Downloads banner (Netflix-style) */}
        <button
          onClick={() => navigate("/")}
          className="w-full flex items-center gap-4 rounded-xl bg-neutral-700/50 hover:bg-neutral-700/70 transition-colors p-4 mb-6 text-left"
        >
          <div className="w-12 h-12 rounded-lg bg-black flex items-center justify-center shrink-0 overflow-hidden">
            <img src={logoMark.url} alt="iBlix" className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm">Find more to download</p>
            <p className="text-xs text-neutral-400 truncate">
              Browse iBlix and tap the download icon on any title
            </p>
          </div>
          <ChevronRight className="h-5 w-5 text-neutral-500" />
        </button>

        {/* Device storage */}
        {info && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <Smartphone className="h-4 w-4 text-neutral-400" />
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Device Storage
              </p>
            </div>
            <div className="h-2 rounded-full bg-neutral-800 overflow-hidden flex">
              <div
                className="h-full bg-neutral-500"
                style={{ width: `${Math.max(0, usagePct - downloadsPct)}%` }}
              />
              <div className="h-full bg-red-600" style={{ width: `${downloadsPct}%` }} />
            </div>
            <div className="flex justify-between text-[11px] text-neutral-400 mt-2">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-600" />
                iBlix {formatBytes(totalUsedByDownloads)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-neutral-500" />
                Other apps
              </span>
              <span>{formatBytes(Math.max(0, info.quota - info.usage))} free</span>
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-neutral-900 flex items-center justify-center">
              <Download className="h-9 w-9 text-neutral-600" />
            </div>
            <p className="font-bold text-lg">No downloads yet</p>
            <p className="text-sm text-neutral-400 mt-1 max-w-xs mx-auto">
              Save titles to watch offline — perfect for flights and commutes.
            </p>
            <button
              onClick={() => navigate("/")}
              className="mt-6 px-6 py-2.5 rounded-md bg-white text-black font-bold text-sm hover:bg-neutral-200 transition-colors"
            >
              Find Something to Download
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {inProgress.length > 0 && (
              <Section title="In progress">
                {inProgress.map((d) => (
                  <DownloadRow
                    key={d.id}
                    item={d}
                    onPlay={playMovie}
                    menuOpen={openMenu === d.id}
                    onToggleMenu={() =>
                      setOpenMenu(openMenu === d.id ? null : d.id)
                    }
                    onRequestDelete={() => setPendingDelete(d)}
                  />
                ))}
              </Section>
            )}

            {completed.length > 0 && (
              <Section title="Downloaded">
                {completed.map((d) => (
                  <DownloadRow
                    key={d.id}
                    item={d}
                    onPlay={playMovie}
                    menuOpen={openMenu === d.id}
                    onToggleMenu={() =>
                      setOpenMenu(openMenu === d.id ? null : d.id)
                    }
                    onRequestDelete={() => setPendingDelete(d)}
                  />
                ))}
              </Section>
            )}
          </div>
        )}

        {/* Delete confirmation dialog */}
        <AnimatePresence>
          {pendingDelete && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
                onClick={cancelDelete}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: 16 }}
                className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-neutral-800 p-5 shadow-2xl border border-neutral-700"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-red-600/20 flex items-center justify-center shrink-0">
                    <Trash2 className="h-5 w-5 text-red-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-white leading-tight">
                      Delete “{pendingDelete.title}”?
                    </h3>
                    <p className="text-sm text-neutral-400 mt-1">
                      This will remove the downloaded video from your device.
                    </p>
                  </div>
                  <button
                    onClick={cancelDelete}
                    className="shrink-0 w-8 h-8 flex items-center justify-center rounded-full hover:bg-neutral-700 transition-colors"
                    aria-label="Close"
                  >
                    <X className="h-4 w-4 text-neutral-400" />
                  </button>
                </div>
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={cancelDelete}
                    className="flex-1 py-2.5 rounded-xl bg-neutral-700 text-white font-bold text-sm hover:bg-neutral-600 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDelete}
                    className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-bold text-sm hover:bg-red-700 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      <BottomNav />
    </div>
  );
};

const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <div>
    <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">
      {title}
    </h2>
    <div className="space-y-3">{children}</div>
  </div>
);

const DownloadRow = ({
  item,
  onPlay,
  menuOpen,
  onToggleMenu,
  onRequestDelete,
}: {
  item: DownloadItem;
  onPlay: (item: DownloadItem) => void;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onRequestDelete: () => void;
}) => {
  const pct = Math.round(
    (item.progress || (item.status === "done" ? 1 : 0)) * 100
  );
  const isDone = item.status === "done";
  const isError = item.status === "error";
  const isActive = item.status === "downloading";

  // Playback progress (percentage watched) — only meaningful once download is complete.
  const saved = isDone
    ? getSavedProgress(item.tmdbId, item.type, item.season ?? 0, item.episode ?? 0)
    : null;
  const watchedPct = saved && saved.duration > 0
    ? Math.min(100, Math.max(0, (saved.time / saved.duration) * 100))
    : 0;
  const finished = watchedPct >= 95;

  return (
    <div
      role={isDone ? "button" : undefined}
      tabIndex={isDone ? 0 : -1}
      onClick={() => isDone && onPlay(item)}
      className={`relative flex gap-3 items-center group rounded-xl bg-neutral-700/40 hover:bg-neutral-700/60 transition-colors p-2.5 ${
        isDone ? "cursor-pointer active:bg-neutral-700/80" : ""
      }`}
    >
      {/* Poster */}
      <div className="relative w-32 h-20 rounded-lg overflow-hidden bg-neutral-800 shrink-0 shadow-lg shadow-black/40 pointer-events-none">
        {item.posterUrl ? (
          <img
            src={item.posterUrl}
            alt={item.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-neutral-800" />
        )}
        {isDone && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <Play className="h-8 w-8 fill-white text-white drop-shadow" />
          </div>
        )}
        {isDone && watchedPct > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/25">
            <div className="h-full bg-red-600" style={{ width: `${watchedPct}%` }} />
          </div>
        )}
        {isActive && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <div className="relative w-10 h-10">
              <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="3"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="#e50914"
                  strokeWidth="3"
                  strokeDasharray={`${(pct / 100) * 94.25} 94.25`}
                  strokeLinecap="round"
                />
              </svg>
              <Pause className="absolute inset-0 m-auto h-3.5 w-3.5 text-white" />
            </div>
          </div>
        )}
      </div>



      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold truncate">{item.title}</p>
        <p className="text-[11px] text-neutral-400 mt-0.5 flex items-center gap-1.5">
          {isDone && <CheckCircle2 className="h-3 w-3 text-emerald-500" />}
          {isError && <AlertTriangle className="h-3 w-3 text-red-500" />}
          <span>
            {isDone
              ? `${formatBytes(item.received || 0)} • ${item.quality}p${
                  watchedPct > 0 ? ` • ${finished ? "Watched" : `${Math.round(watchedPct)}% watched`}` : ""
                }`
              : isError
                ? item.error || "Failed"
                : `${statusLabel[item.status]} • ${pct}%`}
          </span>
        </p>
        {!isDone && !isError && (
          <div className="mt-1.5 h-0.5 rounded-full bg-neutral-800 overflow-hidden">
            <motion.div
              className="h-full bg-red-600"
              animate={{ width: `${pct}%` }}
              transition={{ ease: "linear" }}
            />
          </div>
        )}
      </div>

      {/* Menu */}
      <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={(e) => { e.stopPropagation(); onToggleMenu(); }}
          className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-neutral-800 transition-colors"
          aria-label="Options"
        >
          <MoreVertical className="h-5 w-5 text-neutral-400" />
        </button>
        <AnimatePresence>
          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={(e) => { e.stopPropagation(); onToggleMenu(); }}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute right-0 top-10 z-40 min-w-[160px] rounded-lg bg-neutral-800 border border-neutral-700 shadow-xl overflow-hidden"
              >
                <button
                  onClick={(e) => { e.stopPropagation(); onToggleMenu(); onRequestDelete(); }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left text-red-400 hover:bg-neutral-700"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete download
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Downloads;
