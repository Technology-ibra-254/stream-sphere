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

  const openDetails = (item: DownloadItem) => {
    if (item.plexDetailPath) {
      const enc = encodeDetail(item.plexDetailPath);
      navigate(item.type === "tv" ? `/p/tv/${enc}` : `/p/movie/${enc}`);
      return;
    }
    if (item.tmdbId) {
      navigate(item.type === "tv" ? `/tv/${item.tmdbId}` : `/movie/${item.tmdbId}`);
      return;
    }
    toast.error("Details not available for this download");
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
        <div className="absolute inset-y-0 right-0 w-[25vw] bg-gradient-to-l from-black/25 via-black/10 to-transparent" />
        {/* Dark red bottom overlay for tonal depth */}
        <div className="absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-red-950/90 via-red-950/55 to-transparent" />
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
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary to-yellow-500 flex items-center justify-center shadow-lg shadow-orange-900/40">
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
                <div className="flex flex-col gap-3">
                  {inProgress.map((d) => (
                    <DownloadRow
                      key={d.id}
                      item={d}
                      onPlay={playMovie}
                      menuOpen={openMenu === d.id}
                      onToggleMenu={() => setOpenMenu(openMenu === d.id ? null : d.id)}
                      onRequestDelete={() => setPendingDelete(d)}
                      onOpenDetails={openDetails}
                    />
                  ))}
                </div>
              </Section>
            )}

            {completed.length > 0 && (
              <Section title={`Downloaded · ${completed.length}`}>
                <div className="flex flex-col gap-3">
                  {completed.map((d) => (
                    <DownloadRow
                      key={d.id}
                      item={d}
                      onPlay={playMovie}
                      menuOpen={openMenu === d.id}
                      onToggleMenu={() => setOpenMenu(openMenu === d.id ? null : d.id)}
                      onRequestDelete={() => setPendingDelete(d)}
                      onOpenDetails={openDetails}
                    />
                  ))}
                </div>
              </Section>
            )}

            {cloudOnly.length > 0 && (
              <Section title={`Other devices · ${cloudOnly.length}`}>
                <div className="flex flex-col gap-3">
                  {cloudOnly.map((d) => (
                    <CloudDownloadRow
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
                <div className="pointer-events-none absolute inset-x-0 -top-24 h-40 bg-gradient-to-b from-orange-500/25 to-transparent blur-2xl" />

                <div className="relative px-6 pt-7 pb-5 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-500/15 ring-8 ring-orange-500/5">
                    <Trash2 className="h-7 w-7 text-primary" strokeWidth={2.2} />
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
                    className="flex-1 py-3 rounded-2xl bg-gradient-to-b from-primary via-orange-500 to-yellow-500 hover:brightness-110 active:scale-[0.98] text-black font-black text-sm shadow-lg shadow-orange-900/40 transition-all"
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
 * iBlix horizontal download row — thumbnail, title/meta, red gradient Play pill,
 * kebab menu, and a red gradient progress bar under the thumbnail.
 */
const DownloadRow = ({
  item,
  onPlay,
  menuOpen,
  onToggleMenu,
  onRequestDelete,
  onOpenDetails,
}: {
  item: DownloadItem;
  onPlay: (item: DownloadItem) => void;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onRequestDelete: () => void;
  onOpenDetails: (item: DownloadItem) => void;
}) => {
  const [busy, setBusy] = useState<null | "pause" | "resume" | "retry">(null);

  // Clear the transient busy state when the underlying status actually changes.
  useEffect(() => {
    setBusy(null);
  }, [item.status]);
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

  const sizeMB = item.received
    ? (item.received / (1024 * 1024)).toFixed(1)
    : item.sizeMB
      ? item.sizeMB.toFixed(1)
      : null;

  const metaTitle =
    item.type === "tv" && item.season
      ? `${item.title} ${item.quality}P S${String(item.season).padStart(2, "0")} E${String(item.episode ?? 1).padStart(2, "0")}`
      : `${item.title}${item.quality ? ` ${item.quality}P` : ""}`;

  const bottomLine = isDone
    ? watchedPct > 0
      ? `${Math.round(watchedPct)}% watched`
      : "Ready to play"
    : isError
      ? "Failed — tap ⋮ to retry"
      : `${statusLabel[item.status]} · ${pct}%`;

  const barPct = isDone ? watchedPct : pct;

  return (
    <div className="relative flex items-center gap-3 rounded-2xl bg-neutral-900/60 border border-white/5 p-2 pr-3">
      {/* Thumbnail */}
      <button
        onClick={() => isDone && onPlay(item)}
        disabled={!isDone}
        className={`relative flex-shrink-0 w-[112px] sm:w-[132px] aspect-video rounded-xl overflow-hidden bg-neutral-800 ring-1 ring-white/5 ${
          isDone ? "cursor-pointer active:scale-[0.98]" : "cursor-default"
        } transition-transform`}
      >
        {item.posterUrl ? (
          <img
            src={item.posterUrl}
            alt={item.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-neutral-800" />
        )}
        <div className="absolute inset-0 bg-black/35" />
        {/* iBlix badge */}
        <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-black/70 backdrop-blur px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide">
          <img src={logoMark.url} alt="" className="h-3 w-3 rounded-sm object-cover" />
          iBlix
        </span>
        {/* Center play / status */}
        <div className="absolute inset-0 flex items-center justify-center">
          {isActive ? (
            <div className="relative w-10 h-10">
              <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="3" />
                <circle
                  cx="18" cy="18" r="15" fill="none"
                  stroke="hsl(20 95% 55%)" strokeWidth="3"
                  strokeDasharray={`${(pct / 100) * 94.25} 94.25`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black text-white">
                {pct}%
              </span>
            </div>
          ) : isError ? (
            <AlertTriangle className="h-6 w-6 text-primary" />
          ) : (
            <Play className="h-8 w-8 fill-white text-white drop-shadow-lg" strokeWidth={0} />
          )}
        </div>
        {/* Red gradient progress/watched bar */}
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-black/50">
          <div
            className="h-full bg-gradient-to-r from-primary via-orange-500 to-yellow-500"
            style={{ width: `${barPct}%` }}
          />
        </div>
      </button>

      {/* Title + meta */}
      <div className="flex-1 min-w-0">
        <p className="text-[13px] sm:text-sm font-black text-white truncate leading-tight">
          {metaTitle}
        </p>
        {sizeMB && (
          <p className="text-[11px] text-neutral-500 font-bold mt-1">
            {sizeMB}MB
          </p>
        )}
        <p className="text-[12px] text-neutral-300 font-semibold mt-1 truncate">
          {bottomLine}
        </p>
      </div>

      {/* Kebab menu */}
      <button
        onClick={(e) => { e.stopPropagation(); onToggleMenu(); }}
        className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors flex-shrink-0"
        aria-label="Options"
      >
        <MoreVertical className="h-5 w-5 text-neutral-300" />
      </button>

      {/* Play pill — red gradient (iBlix) */}
      <button
        onClick={() => isDone && onPlay(item)}
        disabled={!isDone}
        className={`flex-shrink-0 px-5 sm:px-6 py-2 rounded-full text-black text-sm font-black tracking-wide shadow-lg transition-all ${
          isDone
            ? "bg-gradient-to-r from-primary via-orange-500 to-yellow-500 shadow-orange-900/40 hover:brightness-110 active:scale-95"
            : "bg-neutral-700 text-neutral-400 shadow-none cursor-not-allowed"
        }`}
      >
        Play
      </button>

      <AnimatePresence>
        {menuOpen && (
          <>
            <div className="fixed inset-0 z-30" onClick={(e) => { e.stopPropagation(); onToggleMenu(); }} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute right-10 top-10 z-40 min-w-[170px] rounded-lg bg-neutral-800 border border-neutral-700 shadow-xl overflow-hidden"
            >
              {isDone && (
                <button
                  onClick={(e) => { e.stopPropagation(); onToggleMenu(); onPlay(item); }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-left text-white hover:bg-neutral-700"
                >
                  <Play className="h-3.5 w-3.5" /> Play
                </button>
              )}
              {(item.status === "downloading" || item.status === "queued") && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMenu();
                    setBusy("pause");
                    downloadsManager.pause(item.id);
                    toast("Download paused", { description: item.title });
                  }}
                  disabled={busy === "pause"}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-left text-white hover:bg-neutral-700 disabled:opacity-60"
                >
                  {busy === "pause" ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" />
                  )}
                  {busy === "pause" ? "Pausing…" : "Pause"}
                </button>
              )}
              {item.status === "paused" && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMenu();
                    setBusy("resume");
                    downloadsManager.resume(item.id);
                    toast("Resuming download", { description: item.title });
                  }}
                  disabled={busy === "resume"}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-left text-white hover:bg-neutral-700 disabled:opacity-60"
                >
                  {busy === "resume" ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  {busy === "resume" ? "Resuming…" : "Resume"}
                </button>
              )}
              {isError && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMenu();
                    setBusy("retry");
                    downloadsManager.retry(item.id);
                    toast("Retrying…", { description: item.title });
                  }}
                  disabled={busy === "retry"}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-left text-white hover:bg-neutral-700 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${busy === "retry" ? "animate-spin" : ""}`} />
                  {busy === "retry" ? "Retrying…" : "Retry"}
                </button>
              )}
              <button
                onClick={(e) => { e.stopPropagation(); onToggleMenu(); onOpenDetails(item); }}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-left text-white hover:bg-neutral-700"
              >
                <ChevronRight className="h-3.5 w-3.5" /> Open details
              </button>
              <div className="h-px bg-neutral-700/70" />
              <button
                onClick={(e) => { e.stopPropagation(); onToggleMenu(); onRequestDelete(); }}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-left text-primary hover:bg-neutral-700"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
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
  const metaTitle =
    item.type === "tv" && item.season
      ? `${item.title} ${item.quality}P S${String(item.season).padStart(2, "0")} E${String(item.episode ?? 1).padStart(2, "0")}`
      : `${item.title}${item.quality ? ` ${item.quality}P` : ""}`;

  return (
    <div className="relative flex items-center gap-3 rounded-2xl bg-neutral-900/60 border border-white/5 p-2 pr-3">
      <div className="relative flex-shrink-0 w-[112px] sm:w-[132px] aspect-video rounded-xl overflow-hidden bg-neutral-800 ring-1 ring-white/5">
        {item.posterUrl ? (
          <img src={item.posterUrl} alt={item.title} loading="lazy" className="w-full h-full object-cover opacity-70" />
        ) : (
          <div className="w-full h-full bg-neutral-800" />
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          <CloudDownload className="h-7 w-7 text-white/90" strokeWidth={2} />
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-[13px] sm:text-sm font-black text-white truncate leading-tight">
          {metaTitle}
        </p>
        {item.sizeMB ? (
          <p className="text-[11px] text-neutral-500 font-bold mt-1">
            {item.sizeMB.toFixed(1)}MB
          </p>
        ) : null}
        <p className="text-[12px] text-neutral-300 font-semibold mt-1 truncate">
          On another device
        </p>
      </div>

      <button
        onClick={onRequestDelete}
        className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors flex-shrink-0"
        aria-label="Remove"
      >
        <Trash2 className="h-4 w-4 text-neutral-300" />
      </button>

      <button
        onClick={() => { setStarting(true); onRehydrate(); }}
        disabled={starting}
        className="flex-shrink-0 px-4 sm:px-5 py-2 rounded-full bg-gradient-to-r from-primary via-orange-500 to-yellow-500 text-black text-sm font-black tracking-wide shadow-lg shadow-orange-900/40 hover:brightness-110 active:scale-95 disabled:opacity-60 transition-all inline-flex items-center gap-1.5"
      >
        <Download className="h-3.5 w-3.5" />
        {starting ? "Starting…" : "Get"}
      </button>
    </div>
  );
};


export default Downloads;
