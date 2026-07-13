import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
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
import { usePlexTrending, encodeDetail } from "@/hooks/use-plexhd";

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
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 420], [0, 90]);
  const heroOpacity = useTransform(scrollY, [0, 420], [1, 0.55]);
  const items = useDownloads();
  const { info, refresh } = useStorageEstimate();
  const { data: suggestions = [] } = usePlexTrending();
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
    <div className="relative min-h-screen bg-neutral-950 text-white overflow-hidden">
      {/* Hero backdrop: mosaic of movie/series cards as one blurred library wall */}
      <div
        ref={heroRef}
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] -z-0 overflow-hidden"
      >
        <motion.div
          style={{ y: heroY, opacity: heroOpacity }}
          className="absolute inset-0"
        >
          <div className="absolute inset-0 brightness-[0.65] scale-105">
            <div className="grid grid-cols-6 sm:grid-cols-8 gap-1 p-1 rotate-1">
              {[
                ...suggestions.slice(0, 48),
                ...suggestions.slice(0, Math.max(0, 48 - suggestions.length)),
              ].map((s, i) => (
                <div
                  key={`${s.detailPath}-${i}`}
                  className="aspect-[2/3] rounded-md overflow-hidden bg-neutral-900"
                >
                  {s.imageUrl ? (
                    <img
                      src={s.imageUrl}
                      alt=""
                      className="h-full w-full object-cover"
                      loading="eager"
                    />
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </motion.div>
        {/* Dark overlays for header readability and top-heavy vignette */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/60 to-neutral-950" />
        <div className="absolute inset-y-0 left-0 w-[35vw] bg-gradient-to-r from-black/70 via-black/35 to-transparent" />
        <div className="absolute inset-y-0 right-0 w-[25vw] bg-gradient-to-l from-black/50 via-black/20 to-transparent" />
        {/* Dark red bottom overlay for tonal depth */}
        <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-red-950/70 via-red-950/30 to-transparent" />
      </div>

      <Navbar />

      <div className="relative z-10 pt-20 pb-32 px-4 sm:px-6 max-w-6xl mx-auto">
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

        {/* Suggestions to download — sliding cards */}
        {suggestions.length > 0 && (
          <div className="mb-6 -mx-4 sm:-mx-6">
            <div className="flex items-center justify-between px-4 sm:px-6 mb-2.5">
              <h2 className="text-[11px] font-black uppercase tracking-[0.15em] text-neutral-300">
                Popular to download
              </h2>
              <button
                onClick={() => navigate("/")}
                className="text-[11px] font-bold text-neutral-400 hover:text-white"
              >
                See all →
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 sm:px-6 pb-2">
              {suggestions.slice(0, 14).map((s) => {
                const isTV = s.type === 2;
                const enc = encodeDetail(s.detailPath);
                const to = isTV ? `/p/tv/${enc}` : `/p/movie/${enc}`;
                return (
                  <div key={s.detailPath} className="flex-shrink-0 w-[112px] group">
                    <button
                      onClick={() => navigate(to, { state: { item: s } })}
                      className="relative w-full aspect-[2/3] rounded-lg overflow-hidden bg-neutral-900 ring-1 ring-white/5 hover:ring-red-600/60 transition-all"
                    >
                      {s.imageUrl && (
                        <img src={s.imageUrl} alt={s.title} loading="lazy" className="h-full w-full object-cover" />
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-1.5">
                        <p className="text-[10px] font-bold text-white truncate">{s.title}</p>
                      </div>
                    </button>
                    <button
                      onClick={() => navigate(to, { state: { item: s } })}
                      className="mt-1.5 w-full flex items-center justify-center gap-1 rounded-md bg-white/10 hover:bg-red-600 active:bg-red-700 transition-colors py-1.5 text-[10px] font-black"
                    >
                      <Download className="h-3 w-3" /> Download
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}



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
    <h2 className="text-[11px] font-black uppercase tracking-[0.15em] text-neutral-400 mb-3">
      {title}
    </h2>
    {children}
  </div>
);

/**
 * Compact Netflix-style poster tile. Portrait aspect, small footprint —
 * many titles fit per row. Title/meta live under the poster.
 */
const DownloadTile = ({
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
  const pct = Math.round((item.progress || (item.status === "done" ? 1 : 0)) * 100);
  const isDone = item.status === "done";
  const isError = item.status === "error";
  const isActive = item.status === "downloading";

  const saved = isDone
    ? getSavedProgress(item.tmdbId, item.type, item.season ?? 0, item.episode ?? 0)
    : null;
  const watchedPct = saved && saved.duration > 0
    ? Math.min(100, Math.max(0, (saved.time / saved.duration) * 100))
    : 0;

  return (
    <div className="group relative">
      <button
        onClick={() => isDone && onPlay(item)}
        disabled={!isDone}
        className={`relative w-full aspect-[2/3] rounded-lg overflow-hidden bg-neutral-900 shadow-lg shadow-black/40 ring-1 ring-white/5 ${
          isDone ? "cursor-pointer hover:ring-red-600/60 active:scale-[0.98]" : "cursor-default"
        } transition-all`}
      >
        {item.posterUrl ? (
          <img src={item.posterUrl} alt={item.title} loading="lazy" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-neutral-800" />
        )}
        {isDone && (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/70 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="w-11 h-11 rounded-full bg-white/95 flex items-center justify-center shadow-xl">
              <Play className="h-5 w-5 fill-black text-black ml-0.5" />
            </div>
          </div>
        )}
        {isDone && (
          <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-black/70 backdrop-blur px-1.5 py-0.5 text-[9px] font-black">
            <CheckCircle2 className="h-2.5 w-2.5 text-emerald-400" /> {item.quality}p
          </span>
        )}
        {isActive && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60">
            <div className="relative w-11 h-11">
              <svg className="w-11 h-11 -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="3" />
                <circle cx="18" cy="18" r="15" fill="none" stroke="#e50914" strokeWidth="3"
                  strokeDasharray={`${(pct / 100) * 94.25} 94.25`} strokeLinecap="round" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black">{pct}%</span>
            </div>
          </div>
        )}
        {isError && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/70">
            <AlertTriangle className="h-6 w-6 text-red-500" />
          </div>
        )}
        {isDone && watchedPct > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/25">
            <div className="h-full bg-red-600" style={{ width: `${watchedPct}%` }} />
          </div>
        )}
        {!isDone && !isError && (
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-black/40">
            <motion.div className="h-full bg-red-600" animate={{ width: `${pct}%` }} transition={{ ease: "linear" }} />
          </div>
        )}
      </button>

      {/* Menu button on tile */}
      <button
        onClick={(e) => { e.stopPropagation(); onToggleMenu(); }}
        className="absolute top-1 right-1 w-7 h-7 flex items-center justify-center rounded-full bg-black/60 backdrop-blur hover:bg-black/80 transition-colors"
        aria-label="Options"
      >
        <MoreVertical className="h-4 w-4" />
      </button>
      <AnimatePresence>
        {menuOpen && (
          <>
            <div className="fixed inset-0 z-30" onClick={(e) => { e.stopPropagation(); onToggleMenu(); }} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute right-1 top-9 z-40 min-w-[150px] rounded-lg bg-neutral-800 border border-neutral-700 shadow-xl overflow-hidden"
            >
              {isError && (
                <button
                  onClick={(e) => { e.stopPropagation(); onToggleMenu(); downloadsManager.retry(item.id); }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-left text-white hover:bg-neutral-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Retry
                </button>
              )}
              <button
                onClick={(e) => { e.stopPropagation(); onToggleMenu(); onRequestDelete(); }}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-left text-red-400 hover:bg-neutral-700"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Title / meta */}
      <div className="mt-2 px-0.5">
        <p className="text-[11px] sm:text-xs font-black text-white truncate leading-tight">{item.title}</p>
        <p className="text-[10px] text-neutral-400 font-bold truncate mt-0.5">
          {item.type === "tv" && item.season ? `S${item.season}·E${item.episode} · ` : ""}
          {isDone
            ? formatBytes(item.received || 0)
            : isError
              ? "Failed"
              : `${statusLabel[item.status]} ${pct}%`}
        </p>
      </div>
    </div>
  );
};

const CloudDownloadTile = ({
  item,
  onRehydrate,
  onRequestDelete,
}: {
  item: DownloadItem;
  onRehydrate: () => void;
  onRequestDelete: () => void;
}) => {
  const [starting, setStarting] = useState(false);
  return (
    <div className="group relative">
      <div className="relative w-full aspect-[2/3] rounded-lg overflow-hidden bg-neutral-900 shadow-lg shadow-black/40 ring-1 ring-white/5">
        {item.posterUrl ? (
          <img src={item.posterUrl} alt={item.title} loading="lazy" className="w-full h-full object-cover opacity-70" />
        ) : (
          <div className="w-full h-full bg-neutral-800" />
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          <CloudDownload className="h-8 w-8 text-white/90" strokeWidth={2} />
        </div>
        <button
          onClick={() => { setStarting(true); onRehydrate(); }}
          disabled={starting}
          className="absolute inset-x-1.5 bottom-1.5 rounded-md bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white text-[10px] font-black py-1.5 flex items-center justify-center gap-1"
        >
          <Download className="h-3 w-3" /> {starting ? "Starting…" : "Get"}
        </button>
        <button
          onClick={onRequestDelete}
          className="absolute top-1 right-1 w-7 h-7 flex items-center justify-center rounded-full bg-black/60 backdrop-blur hover:bg-black/80"
          aria-label="Remove"
        >
          <Trash2 className="h-3.5 w-3.5 text-neutral-300" />
        </button>
      </div>
      <div className="mt-2 px-0.5">
        <p className="text-[11px] sm:text-xs font-black text-white truncate leading-tight">{item.title}</p>
        <p className="text-[10px] text-neutral-400 font-bold truncate mt-0.5">
          {item.type === "tv" && item.season ? `S${item.season}·E${item.episode} · ` : ""}{item.quality}p
        </p>
      </div>
    </div>
  );
};


export default Downloads;
