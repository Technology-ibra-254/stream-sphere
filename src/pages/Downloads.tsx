import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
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
  RefreshCw,
  CloudDownload,
} from "lucide-react";
import { toast } from "sonner";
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
  cloud: "On another device",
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

  const inProgress = items.filter((d) => d.status !== "done" && d.status !== "cloud");
  const completed = items.filter((d) => d.status === "done");
  const cloudOnly = items.filter((d) => d.status === "cloud");

  const playMovie = (item: DownloadItem) => {
    if (!item.localPath) return;
    // Prefer the PlexHD detailPath route — downloads originate from PlexHD so
    // the VideoPlayer resolves the offline copy via detailPathToId(detailPath).
    if (item.plexDetailPath) {
      const dp = encodeURIComponent(item.plexDetailPath);
      if (item.type === "tv") {
        const s = item.season ?? 1;
        const e = item.episode ?? 1;
        navigate(`/p/watch/tv/${dp}?s=${s}&e=${e}`);
      } else {
        navigate(`/p/watch/movie/${dp}`);
      }
      return;
    }
    // Legacy fallback for any pre-existing TMDB-keyed downloads.
    if (!item.tmdbId) return;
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
    <div className="min-h-screen bg-neutral-950 text-white">
      <Navbar />

      <div className="pt-20 pb-32 px-4 sm:px-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Downloads</h1>
            <p className="text-xs text-neutral-400 mt-1 font-bold">
              {items.length === 0
                ? "Nothing yet"
                : `${completed.length} ready · ${inProgress.length} in progress`}
            </p>
          </div>
          <div className="relative">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center shadow-lg shadow-red-900/40">
              <Download className="h-5 w-5" />
            </div>
            {completed.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full bg-white text-black text-[10px] font-black flex items-center justify-center border-2 border-neutral-950 shadow">
                {completed.length > 99 ? "99+" : completed.length}
              </span>
            )}
          </div>
        </div>

        {/* Smart Downloads banner */}
        <button
          onClick={() => navigate("/")}
          className="w-full flex items-center gap-3 rounded-xl bg-neutral-900/80 hover:bg-neutral-800/90 transition-colors p-3 mb-6 text-left border border-white/5"
        >
          <div className="w-10 h-10 rounded-lg bg-black flex items-center justify-center shrink-0 overflow-hidden">
            <img src={logoMark.url} alt="iBlix" className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-black text-sm">Find more to download</p>
            <p className="text-[11px] text-neutral-400 truncate font-semibold">
              Tap the download icon on any title
            </p>
          </div>
          <ChevronRight className="h-5 w-5 text-neutral-500" />
        </button>

        {/* Device storage — compact strip */}
        {info && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Smartphone className="h-3.5 w-3.5 text-neutral-400" />
                <p className="text-[10px] font-black uppercase tracking-[0.15em] text-neutral-400">
                  Device Storage
                </p>
              </div>
              <span className="text-[10px] font-bold text-neutral-400">
                {formatBytes(Math.max(0, info.quota - info.usage))} free
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-neutral-900 overflow-hidden flex">
              <div className="h-full bg-neutral-700" style={{ width: `${Math.max(0, usagePct - downloadsPct)}%` }} />
              <div className="h-full bg-red-600" style={{ width: `${downloadsPct}%` }} />
            </div>
            <div className="flex gap-4 text-[10px] text-neutral-400 mt-1.5 font-bold">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-600" /> iBlix {formatBytes(totalUsedByDownloads)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-neutral-700" /> Other apps
              </span>
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-neutral-900 flex items-center justify-center">
              <Download className="h-9 w-9 text-neutral-600" />
            </div>
            <p className="font-black text-lg">No downloads yet</p>
            <p className="text-sm text-neutral-400 mt-1 max-w-xs mx-auto font-semibold">
              Save titles to watch offline — perfect for flights and commutes.
            </p>
            <button
              onClick={() => navigate("/")}
              className="mt-6 px-6 py-2.5 rounded-md bg-white text-black font-black text-sm hover:bg-neutral-200 transition-colors"
            >
              Find Something to Download
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {inProgress.length > 0 && (
              <Section title={`In progress · ${inProgress.length}`}>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3 sm:gap-4">
                  {inProgress.map((d) => (
                    <DownloadTile
                      key={d.id}
                      item={d}
                      onPlay={playMovie}
                      menuOpen={openMenu === d.id}
                      onToggleMenu={() => setOpenMenu(openMenu === d.id ? null : d.id)}
                      onRequestDelete={() => setPendingDelete(d)}
                    />
                  ))}
                </div>
              </Section>
            )}

            {completed.length > 0 && (
              <Section title={`Downloaded · ${completed.length}`}>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3 sm:gap-4">
                  {completed.map((d) => (
                    <DownloadTile
                      key={d.id}
                      item={d}
                      onPlay={playMovie}
                      menuOpen={openMenu === d.id}
                      onToggleMenu={() => setOpenMenu(openMenu === d.id ? null : d.id)}
                      onRequestDelete={() => setPendingDelete(d)}
                    />
                  ))}
                </div>
              </Section>
            )}

            {cloudOnly.length > 0 && (
              <Section title={`Other devices · ${cloudOnly.length}`}>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3 sm:gap-4">
                  {cloudOnly.map((d) => (
                    <CloudDownloadTile
                      key={d.id}
                      item={d}
                      onRehydrate={() => {
                        downloadsManager.rehydrate(d.id);
                        toast.success("Downloading to this device", {
                          description: `${d.title}${d.type === "tv" && d.season ? ` · S${d.season} E${d.episode}` : ""} · ${d.quality}p`,
                        });
                      }}
                      onRequestDelete={() => setPendingDelete(d)}
                    />
                  ))}
                </div>
              </Section>
            )}
          </div>
        )}
      </div>

      <BottomNav />


      {/* Delete confirmation dialog — portaled to body so it centers on the viewport
          regardless of parent containers, and sits above BottomNav. */}
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {pendingDelete && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-download-title"
              className="fixed inset-0 z-[200] flex items-center justify-center px-4"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="absolute inset-0 bg-black/75 backdrop-blur-md"
                onClick={cancelDelete}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ type: "spring", stiffness: 320, damping: 28 }}
                className="relative w-full max-w-[360px] overflow-hidden rounded-3xl bg-gradient-to-b from-neutral-800 to-neutral-900 border border-white/10 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7)]"
              >
                {/* Top accent glow */}
                <div className="pointer-events-none absolute inset-x-0 -top-24 h-40 bg-gradient-to-b from-red-600/25 to-transparent blur-2xl" />

                <div className="relative px-6 pt-7 pb-5 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-600/15 ring-8 ring-red-600/5">
                    <Trash2 className="h-7 w-7 text-red-500" strokeWidth={2.2} />
                  </div>

                  <h3
                    id="delete-download-title"
                    className="text-lg font-black tracking-tight text-white"
                  >
                    Delete download?
                  </h3>
                  <p className="mt-1.5 text-sm text-neutral-400 line-clamp-2 px-2">
                    <span className="font-semibold text-neutral-200">{pendingDelete.title}</span>
                  </p>
                  <p className="mt-2 text-xs text-neutral-500 px-2">
                    This removes the file from your device. You can download it again anytime.
                  </p>

                  {pendingDelete.received ? (
                    <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-[11px] font-bold text-neutral-300">
                      <Smartphone className="h-3 w-3" />
                      Frees {formatBytes(pendingDelete.received)}
                    </div>
                  ) : null}
                </div>

                <div className="relative flex gap-2.5 px-5 pb-5">
                  <button
                    onClick={cancelDelete}
                    className="flex-1 py-3 rounded-2xl bg-white/[0.07] hover:bg-white/[0.12] active:bg-white/[0.15] text-white font-bold text-sm transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDelete}
                    className="flex-1 py-3 rounded-2xl bg-gradient-to-b from-red-500 to-red-700 hover:brightness-110 active:scale-[0.98] text-white font-black text-sm shadow-lg shadow-red-900/40 transition-all"
                  >
                    Delete
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body,
      )}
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
        {isError && (
          <button
            onClick={(e) => { e.stopPropagation(); downloadsManager.retry(item.id); }}
            className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-600/15 hover:bg-red-600/25 text-red-400 text-[11px] font-bold px-3 py-1"
          >
            <RefreshCw className="h-3 w-3" />
            {item.received ? `Resume ${Math.round(pct)}%` : "Retry"}
          </button>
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

const CloudDownloadRow = ({
  item,
  onRehydrate,
  onRequestDelete,
}: {
  item: DownloadItem;
  onRehydrate: () => void;
  onRequestDelete: () => void;
}) => {
  const [starting, setStarting] = useState(false);
  const size = item.sizeMB
    ? `${item.sizeMB < 1024 ? `${Math.round(item.sizeMB)} MB` : `${(item.sizeMB / 1024).toFixed(1)} GB`}`
    : null;

  return (
    <div className="relative flex gap-3 items-center rounded-xl bg-neutral-700/40 hover:bg-neutral-700/60 transition-colors p-2.5">
      <div className="relative w-32 h-20 rounded-lg overflow-hidden bg-neutral-800 shrink-0 shadow-lg shadow-black/40">
        {item.posterUrl ? (
          <img src={item.posterUrl} alt={item.title} className="w-full h-full object-cover opacity-70" />
        ) : (
          <div className="w-full h-full bg-neutral-800" />
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <CloudDownload className="h-7 w-7 text-white/90" strokeWidth={2} />
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold truncate">{item.title}</p>
        <p className="text-[11px] text-neutral-400 mt-0.5 truncate">
          {item.type === "tv" && item.season
            ? `S${item.season} E${item.episode} • `
            : ""}
          {item.quality}p{size ? ` • ${size}` : ""}
        </p>
        <button
          onClick={() => { setStarting(true); onRehydrate(); }}
          disabled={starting}
          className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white text-[11px] font-bold px-3 py-1"
        >
          <Download className="h-3 w-3" />
          {starting ? "Starting…" : "Download to this device"}
        </button>
      </div>

      <button
        onClick={onRequestDelete}
        className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-neutral-800 transition-colors shrink-0"
        aria-label="Remove from library"
      >
        <Trash2 className="h-4 w-4 text-neutral-400" />
      </button>
    </div>
  );
};


export default Downloads;
