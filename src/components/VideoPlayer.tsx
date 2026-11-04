import { Capacitor } from "@capacitor/core";
import { enterImmersive, exitImmersive } from "@/lib/immersive";
import { nativePipSupported, enterNativePip, exitNativePip, watchNativePip } from "@/lib/pip";
import { getOfflineMovie, resolveOfflineSrc } from "@/services/offline";
import { useEffect, useRef, useState, useCallback } from "react";
import Hls from "hls.js";
import { AlertTriangle, Lock, Unlock, RefreshCw, Settings2, Subtitles, PictureInPicture2, Play, Pause, RotateCcw, RotateCw, Smartphone, Download as DownloadIcon, Maximize, Minimize, ChevronDown, Loader2, Ratio } from "lucide-react";

const SPEEDS = [0.5, 1, 1.25, 1.5, 2];
const INTRO_SKIP_SECONDS = 85;
/** Standalone control icon — no background chip, Netflix style. */
const PILL = "flex flex-shrink-0 items-center gap-1.5 px-1.5 py-1.5 text-white/90 hover:text-white transition-colors active:scale-95";

import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { getSourcePriorityCandidates, getStartupStreamIndex, isFreshDirectUrl, plexhd, type PlexHDStream, type PlexHDCaption } from "@/services/plexhd";
import { getSavedProgress, saveProgressToStore } from "@/hooks/use-watchlist";
import { fetchRemoteProgress } from "@/services/progress-sync";
import { GENERIC_ERROR_MESSAGE, SOURCE_UNAVAILABLE_MESSAGE, userErrorMessage } from "@/lib/user-error";


interface NextEpisodeInfo {
  season: number;
  episode: number;
  name?: string;
  still?: string | null;
  overview?: string;
}

interface VideoPlayerProps {
  tmdbId: number;
  type: "movie" | "tv";
  title: string;
  year?: string;
  season?: number;
  episode?: number;
  posterUrl?: string;
  /** Extra matching signals from TMDB — improve PlexHD resolution accuracy. */
  originalTitle?: string;
  runtimeMinutes?: number;
  /** When set, skip title-matching entirely and use this PlexHD detailPath directly. */
  plexDetailPath?: string;
  onSourcesResolved?: (sources: PlexHDStream[], captions: PlexHDCaption[]) => void;
  /** Externally-controlled subtitle selection. When provided, overrides the built-in CC menu. Use `null` for Off, or a caption URL from the resolved captions. */
  selectedCaptionUrl?: string | null;
  nextEpisode?: NextEpisodeInfo | null;
  onPlayNext?: () => void;
  /** Trailer preview shown before the title for eligible signed-in users. */
  trailerUrl?: string | null;
  /** Prevents full-stream resolution and playback for non-premium users. */
  allowTitlePlayback?: boolean;
  onTrailerEnded?: () => void;
  /** Bumped by the page's Play/Resume button — skips the trailer and starts/resumes the title. */
  playToken?: number;
  /** Reports live playback state so the page can show Play / Resume and progress. */
  onPlaybackState?: (s: { playing: boolean; currentTime: number; duration: number }) => void;
}

/** Aspect-ratio / zoom modes cycled from the control bar. */
const FIT_MODES = [
  { label: "Fit", cls: "object-contain" },
  { label: "Fill", cls: "object-cover" },
  { label: "Stretch", cls: "object-fill" },
] as const;


/**
 * Native HLS/MP4 player backed by PlexHD via the plexhd-proxy edge function.
 * - Auto-resolves PlexHD detailPath from the TMDB title.
 * - Quality selector from stream[].
 * - Subtitle selector from caption[].
 * - Auto-fallback to the next lower quality on failure.
 * - Optional lock overlay that blocks touches without pausing playback.
 */
const VideoPlayer = ({
  tmdbId, type, title, year, season = 0, episode = 0, posterUrl,
  originalTitle, runtimeMinutes, plexDetailPath, onSourcesResolved,
  selectedCaptionUrl,
  nextEpisode, onPlayNext,
  trailerUrl, allowTitlePlayback = true, onTrailerEnded, playToken = 0, onPlaybackState,

}: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const resumeAppliedRef = useRef(false);
  const playAfterSeekRef = useRef(false);
  // Monotonic counter — bumped on every loadSources() call so stale async
  // resolutions from a previous title/episode can no-op instead of clobbering
  // state after navigation.
  const loadTokenRef = useRef(0);
  const activeOnlineSourceRef = useRef<{ detailPath: string; season: number; episode: number } | null>(null);
  const streamRefreshAttemptsRef = useRef(0);
  // Backoff state for "source busy" (429/503) retries on the same stream.
  const busyRetriesRef = useRef(0);
  const srcIdxRef = useRef(0);
  const retryTimerRef = useRef<number | null>(null);
  const cancelledRef = useRef(false);
  // Track the currently-active offline blob URL so we can revoke it even if
  // the offline useEffect cleanup misses it (e.g. offline→online switch).
  const activeBlobUrlRef = useRef<string | null>(null);

  const [streams, setStreams] = useState<PlexHDStream[]>([]);
  const [captions, setCaptions] = useState<PlexHDCaption[]>([]);
  const [qualityIdx, setQualityIdx] = useState(0);
  const [captionIdx, setCaptionIdx] = useState<number>(-1);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  // True once the media element has actually rendered its first frames.
  const [started, setStarted] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Failures also surface as a toast; the on-screen overlay owns retry.
  useEffect(() => {
    if (status !== "error") return;
    toast.error(errorMsg || GENERIC_ERROR_MESSAGE, {
      description: "Tap Retry on the player to try again.",
      duration: 4000,
    });
  }, [status, errorMsg]);


  const [locked, setLocked] = useState(false);
  const [fitIdx, setFitIdx] = useState(0);
  const [menuOpen, setMenuOpen] = useState<null | "quality" | "subtitle">(null);
  const [autoRotated, setAutoRotated] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimerRef = useRef<number | null>(null);
  const [offlineWebPath, setOfflineWebPath] = useState<string | null>(null);
  const [isOfflineMovie, setIsOfflineMovie] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [scrubbing, setScrubbing] = useState(false);
  const [upNextVisible, setUpNextVisible] = useState(false);
  const [upNextCountdown, setUpNextCountdown] = useState(10);
  const [upNextDismissed, setUpNextDismissed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLandscapeLocked, setIsLandscapeLocked] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);

  // Release any native orientation lock when the player unmounts.
  useEffect(() => {
    return () => {
      if (!Capacitor.isNativePlatform()) return;
      void import("@capacitor/screen-orientation")
        .then(({ ScreenOrientation }) => ScreenOrientation.unlock())
        .catch(() => {});
    };
  }, []);


  // ---- Trailer-first playback ------------------------------------------------
  // The trailer plays inside this same player. Premium users can skip it; free
  // users are redirected after it ends and never resolve the full title stream.
  const trailerVideoRef = useRef<HTMLVideoElement>(null);
  const [trailerDone, setTrailerDone] = useState(false);
  const [trailerStarted, setTrailerStarted] = useState(false);
  useEffect(() => { setTrailerDone(false); }, [plexDetailPath, tmdbId, season, episode, trailerUrl]);
  const trailerActive = !!trailerUrl && !trailerDone;
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (trailerActive) {
      v.muted = true;
      v.pause();
    } else if (trailerUrl && allowTitlePlayback) {
      v.muted = false;
      v.play().catch(() => { /* user gesture may be required */ });
    }
  }, [trailerActive, trailerUrl, allowTitlePlayback]);

  // Page Play/Resume button — skip any trailer, then play or resume the title.
  useEffect(() => {
    if (!playToken || !allowTitlePlayback) return;
    setTrailerDone(true);
    const v = videoRef.current;
    if (!v) return;
    v.muted = false;
    v.play().catch(() => { /* ignore */ });
  }, [playToken, allowTitlePlayback]);

  // Report playback state upward (Play vs Resume, remaining time).
  useEffect(() => {
    onPlaybackState?.({ playing: isPlaying && !trailerActive, currentTime, duration });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, currentTime, duration, trailerActive]);


  const revealControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => setControlsVisible(false), 3500);
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v || !allowTitlePlayback) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
    revealControls();
  }, [allowTitlePlayback, revealControls]);

  const skip = useCallback((delta: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min((v.duration || 0), v.currentTime + delta));
    revealControls();
  }, [revealControls]);

  const toggleRotate = useCallback(async () => {
    const el = containerRef.current as (HTMLElement & { requestFullscreen?: () => Promise<void> }) | null;
    const doc = document as Document & { fullscreenElement?: Element; exitFullscreen?: () => Promise<void> };
    const orient = screen.orientation as unknown as { lock?: (o: string) => Promise<void>; unlock?: () => void; type?: string };

    // Installed Android app: use the native plugin, the web orientation API is
    // a no-op inside the Capacitor WebView.
    if (Capacitor.isNativePlatform()) {
      try {
        const { ScreenOrientation } = await import("@capacitor/screen-orientation");
        const current = await ScreenOrientation.orientation();
        const goingLandscape = !current.type.startsWith("landscape");
        await ScreenOrientation.lock({ orientation: goingLandscape ? "landscape" : "portrait" });
        setIsLandscapeLocked(goingLandscape);
      } catch { /* ignore */ }
      revealControls();
      return;
    }

    const isLandscape = (orient?.type || "").startsWith("landscape");
    try {
      if (!doc.fullscreenElement && el?.requestFullscreen) {
        await el.requestFullscreen().catch(() => {});
      }
      if (isLandscape) {
        try { await orient?.lock?.("portrait"); } catch { /* ignore */ }
      } else {
        try { await orient?.lock?.("landscape"); } catch { /* ignore */ }
      }
    } catch { /* ignore */ }
    revealControls();
  }, [revealControls]);


  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current as (HTMLElement & { requestFullscreen?: () => Promise<void>; webkitRequestFullscreen?: () => Promise<void> }) | null;
    const doc = document as Document & { fullscreenElement?: Element; webkitFullscreenElement?: Element; exitFullscreen?: () => Promise<void>; webkitExitFullscreen?: () => Promise<void> };
    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else if (el) {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      }
    } catch { /* ignore */ }
    revealControls();
  }, [revealControls]);

  // Track fullscreen state so the button shows the right icon, and drive the
  // native immersive mode so the picture clears the notch / gesture bar.
  useEffect(() => {
    const doc = document as Document & { webkitFullscreenElement?: Element };
    const onChange = () => {
      const active = !!(document.fullscreenElement || doc.webkitFullscreenElement);
      setIsFullscreen(active);
      void (active ? enterImmersive() : exitImmersive());
    };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
      void exitImmersive();
    };
  }, []);

  // Picture-in-picture also renders over the system bars on Android.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onEnter = () => void enterImmersive();
    const onLeave = () => {
      if (!document.fullscreenElement) void exitImmersive();
    };
    v.addEventListener("enterpictureinpicture", onEnter);
    v.addEventListener("leavepictureinpicture", onLeave);
    return () => {
      v.removeEventListener("enterpictureinpicture", onEnter);
      v.removeEventListener("leavepictureinpicture", onLeave);
    };
  }, []);


  const downloadCaption = useCallback(async (c: PlexHDCaption) => {
    try {
      const res = await fetch(c.url);
      if (!res.ok) throw new Error("fetch failed");
      const blob = await res.blob();
      const ext = /\.vtt(\?|$)/i.test(c.url) ? "vtt" : /\.srt(\?|$)/i.test(c.url) ? "srt" : "vtt";
      const safe = (title || "subtitle").replace(/[^\w\s-]+/g, "").trim().replace(/\s+/g, "_");
      const seg = season && episode ? `_S${season}E${episode}` : "";
      const filename = `${safe}${seg}_${(c.lanName || c.lan || "sub").replace(/\s+/g, "_")}.${ext}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch { /* ignore */ }
  }, [title, season, episode]);

  const fmt = (s: number) => {
    if (!isFinite(s) || s < 0) s = 0;
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = Math.floor(s % 60);
    const mm = m.toString().padStart(h > 0 ? 2 : 1, "0");
    const ss = sec.toString().padStart(2, "0");
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  };

  const loadSources = useCallback(async (opts?: { forceRefresh?: boolean }) => {
    const token = ++loadTokenRef.current;
    const isStale = () => token !== loadTokenRef.current;

    if (!allowTitlePlayback) {
      setStreams([]);
      setCaptions([]);
      setStatus("ready");
      setStarted(false);
      setBuffering(false);
      setErrorMsg("");
      return;
    }

    setStatus("loading");
    setStarted(false);
    setBuffering(false);
    setErrorMsg("");
    if (!opts?.forceRefresh) streamRefreshAttemptsRef.current = 0;
    resumeAppliedRef.current = false;
    playAfterSeekRef.current = false;

    // Pull remote resume position in the background after the relevant stream is
    // resolved so playback does not wait behind a slow progress sync request.
    void (async () => {
      try {
        const remote = await fetchRemoteProgress(tmdbId, type, season, episode);
        if (isStale()) return;
        if (remote && remote.time > 5) {
          const local = getSavedProgress(tmdbId, type, season, episode);
          if (!local || remote.updated > (local.updated || 0)) {
            saveProgressToStore(tmdbId, type, season, episode, remote.time, remote.duration || 0);
          }
        }
      } catch { /* ignore */ }
    })();

    const offlineMovie = getOfflineMovie(tmdbId, type === "tv" ? season : undefined, type === "tv" ? episode : undefined);

    if (offlineMovie?.localPath) {
      const src = await resolveOfflineSrc(offlineMovie);
      if (isStale()) {
        // A newer load started while we were resolving — throw away the
        // freshly-created blob URL so it doesn't leak.
        if (src && src.startsWith("blob:")) {
          try { URL.revokeObjectURL(src); } catch { /* ignore */ }
        }
        return;
      }
      if (src) {
        // Revoke any previous blob before swapping in the new one.
        if (activeBlobUrlRef.current && activeBlobUrlRef.current !== src && activeBlobUrlRef.current.startsWith("blob:")) {
          try { URL.revokeObjectURL(activeBlobUrlRef.current); } catch { /* ignore */ }
        }
        activeBlobUrlRef.current = src.startsWith("blob:") ? src : null;
        setOfflineWebPath(src);
        setIsOfflineMovie(true);
        setStatus("ready");
        return;
      }
    }

    // Switching to online — release any lingering offline blob.
    if (activeBlobUrlRef.current) {
      try { URL.revokeObjectURL(activeBlobUrlRef.current); } catch { /* ignore */ }
      activeBlobUrlRef.current = null;
    }
    setOfflineWebPath(null);
    setIsOfflineMovie(false);

    // ---------- Online playback ----------
    try {
      let dp = plexDetailPath;
      if (!dp) {
        const resolved = await plexhd.resolveDetailPath(title, year, type, { originalTitle, runtimeMinutes });
        if (isStale()) return;
        if (!resolved) {
          setStatus("error");
          setErrorMsg(SOURCE_UNAVAILABLE_MESSAGE);
          return;
        }
        dp = resolved.detailPath;
      }
      const seaArg = type === "tv" ? season : 0;
      const epsArg = type === "tv" ? episode : 0;
      activeOnlineSourceRef.current = { detailPath: dp, season: seaArg, episode: epsArg };
      const src = await plexhd.vidSource(dp, seaArg, epsArg, { forceRefresh: opts?.forceRefresh });
      if (isStale()) return;
      if (!src.stream?.length) {
        setStatus("error");
        setErrorMsg(SOURCE_UNAVAILABLE_MESSAGE);
        return;
      }
      // Keep qualities ordered for the selector, but start at a balanced
      // resolution so the first frame arrives sooner on typical connections.
      const sorted = [...src.stream].sort((a, b) => b.quality - a.quality);
      setStreams(sorted);
      setCaptions(src.caption ?? []);
      // Subtitles start OFF — user opts in from the Subtitles tab.
      setCaptionIdx(-1);
      setQualityIdx(getStartupStreamIndex(sorted));
      onSourcesResolved?.(sorted, src.caption ?? []);
    } catch (e) {
      if (isStale()) return;
      setStatus("error");
      setErrorMsg(userErrorMessage(e));
    }
  }, [title, year, type, season, episode, originalTitle, runtimeMinutes, plexDetailPath, onSourcesResolved, allowTitlePlayback]);

  useEffect(() => { void loadSources(); }, [loadSources]);

  // ---- Stability watchdogs --------------------------------------------------
  // Signed stream URLs occasionally resolve but never start (expired mirror,
  // cold edge function). Instead of spinning forever, re-sign and retry, then
  // fall back to the next quality before finally surfacing an error.
  const loadWatchdogAttemptsRef = useRef(0);
  useEffect(() => {
    loadWatchdogAttemptsRef.current = 0;
  }, [plexDetailPath, tmdbId, season, episode]);

  useEffect(() => {
    if (status !== "loading" || isOfflineMovie) return;
    const t = window.setTimeout(() => {
      if (loadWatchdogAttemptsRef.current >= 2) {
        setStatus("error");
        setErrorMsg(SOURCE_UNAVAILABLE_MESSAGE);
        return;
      }
      loadWatchdogAttemptsRef.current += 1;
      const active = activeOnlineSourceRef.current;
      if (active) plexhd.clearVidSource(active.detailPath, active.season, active.episode);
      void loadSources({ forceRefresh: true });
    }, 20000);
    return () => window.clearTimeout(t);
  }, [status, isOfflineMovie, loadSources, streams]);

  // Long mid-playback stalls: try the next quality (different mirror), then re-sign.
  useEffect(() => {
    if (!buffering || isOfflineMovie) return;
    const t = window.setTimeout(() => {
      const v = videoRef.current;
      if (!v || !v.paused) {
        if (qualityIdx < streams.length - 1) {
          setQualityIdx((i) => i + 1);
          return;
        }
        const active = activeOnlineSourceRef.current;
        if (active && loadWatchdogAttemptsRef.current < 2) {
          loadWatchdogAttemptsRef.current += 1;
          plexhd.clearVidSource(active.detailPath, active.season, active.episode);
          void loadSources({ forceRefresh: true });
        }
      }
    }, 25000);
    return () => window.clearTimeout(t);
  }, [buffering, isOfflineMovie, qualityIdx, streams.length, loadSources]);


  // Release any active blob URL on unmount.
  useEffect(() => {
    return () => {
      if (activeBlobUrlRef.current) {
        try { URL.revokeObjectURL(activeBlobUrlRef.current); } catch { /* ignore */ }
        activeBlobUrlRef.current = null;
      }
    };
  }, []);
  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;
    if (!allowTitlePlayback) {
      if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null; }
      video.pause();
      video.removeAttribute("src");
      video.load();
      setIsPlaying(false);
      setStarted(false);
      return;
    }

    // Resolve the resume time once per source change.
    const saved = getSavedProgress(tmdbId, type, season, episode);
    const resumeTime =
      saved?.time && saved.time > 5 && (!saved.duration || saved.time < saved.duration - 15)
        ? Math.floor(saved.time)
        : 0;

    // -------- OFFLINE PLAYBACK --------
    if (isOfflineMovie && offlineWebPath) {
      if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null; }

      // Persist progress so backgrounding the app never loses the resume point.
      let lastSave = 0;
      const persist = () => {
        if (!video.duration || Number.isNaN(video.duration)) return;
        saveProgressToStore(tmdbId, type, season, episode, video.currentTime, video.duration);
      };
      const handleTimeUpdate = () => {
        const now = Date.now();
        if (now - lastSave < 3000) return;
        lastSave = now;
        persist();
      };

      const applySrc = (url: string) => {
        video.src = url;
        try { video.load(); } catch { /* ignore */ }
      };
      applySrc(offlineWebPath);

      // Seek programmatically once metadata is available — media-fragment `#t=`
      // is unreliable on blob: URLs and capacitor:// URLs.
      const handleLoadedMeta = () => {
        if (resumeTime > 0 && !resumeAppliedRef.current) {
          const target = Math.min(resumeTime, (video.duration || resumeTime) - 1);
          try { video.currentTime = target; } catch { /* ignore */ }
          resumeAppliedRef.current = true;
        }
      };
      const handleCanPlay = () => {
        setStatus("ready");
        video.play().catch(() => {});
      };

      // Android WebViews sometimes invalidate blob:/capacitor:// URLs after
      // long backgrounding. If the current URL fails, ask loadSources to
      // rebuild a fresh source — but cap retries so a truly-broken file
      // can't spin forever.
      let offlineRetries = 0;
      let lastReload = 0;
      const requestReload = () => {
        const now = Date.now();
        if (offlineRetries >= 2 || now - lastReload < 1500) {
          setStatus("error");
          setErrorMsg("Couldn't open the offline file. Try re-downloading it.");
          return;
        }
        offlineRetries += 1;
        lastReload = now;
        void loadSources();
      };
      const handleError = () => requestReload();
      const handleVisibility = () => {
        if (document.visibilityState === "hidden") { persist(); return; }
        if (video.error) requestReload();
      };

      video.addEventListener("loadedmetadata", handleLoadedMeta);
      video.addEventListener("canplay", handleCanPlay);
      video.addEventListener("error", handleError);
      video.addEventListener("timeupdate", handleTimeUpdate);
      video.addEventListener("pause", persist);
      window.addEventListener("pagehide", persist);
      document.addEventListener("visibilitychange", handleVisibility);

      return () => {
        persist();
        video.removeEventListener("loadedmetadata", handleLoadedMeta);
        video.removeEventListener("canplay", handleCanPlay);
        video.removeEventListener("error", handleError);
        video.removeEventListener("timeupdate", handleTimeUpdate);
        video.removeEventListener("pause", persist);
        window.removeEventListener("pagehide", persist);
        document.removeEventListener("visibilitychange", handleVisibility);
        // Note: blob URL ownership lives on activeBlobUrlRef; loadSources /
        // unmount cleanup revokes it. Don't revoke here or a reload from
        // handleError would race against its own src.
      };
    }

    const current = streams[qualityIdx];
    if (!current) return;

    // A page may stay open until the host's short-lived `t` signature expires.
    // Refresh before assigning a stale URL to the media element; otherwise it
    // fails direct playback and then reaches the proxy as a confusing 503.
    if (current.directUrl && !isFreshDirectUrl(current.directUrl, 30)) {
      const active = activeOnlineSourceRef.current;
      if (active && streamRefreshAttemptsRef.current < 2) {
        streamRefreshAttemptsRef.current += 1;
        plexhd.clearVidSource(active.detailPath, active.season, active.episode);
        void loadSources({ forceRefresh: true });
      } else {
        setStatus("error");
        setErrorMsg(SOURCE_UNAVAILABLE_MESSAGE);
      }
      return;
    }

    cancelledRef.current = false;
    busyRetriesRef.current = 0;
    srcIdxRef.current = 0;
    if (retryTimerRef.current) { window.clearTimeout(retryTimerRef.current); retryTimerRef.current = null; }

    // Android WebView uses the dedicated media proxy first; browsers try the
    // raw source first and fall back to that proxy when CORS or host rules block it.
    const candidates = getSourcePriorityCandidates(current, Capacitor.isNativePlatform());
    if (candidates.length === 0) {
      setStatus("error");
      setErrorMsg(SOURCE_UNAVAILABLE_MESSAGE);
      return;
    }

    // Tiny warm-up: ask the browser to establish a connection for the very
    // first stream URL in the background. This is intentionally limited to a
    // 1-byte range request and ignored on failure so it does not block playback.
    const warmFirstSource = (src: string) => {
      if (!src || src.startsWith("blob:")) return;
      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 1200);
        void fetch(src, { headers: { Range: "bytes=0-1" }, signal: controller.signal, cache: "force-cache" })
          .catch(() => {})
          .finally(() => window.clearTimeout(timer));
      } catch { /* ignore */ }
    };
    warmFirstSource(candidates[0]);

    // Clean up any previous hls instance.
    if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null; }

    const isHls = /\.m3u8(\?|$)/i.test(current.url);

    const handleCanPlay = () => {
      setStatus("ready");
      video.play().catch(() => {});
      if (!autoRotated) {
        setAutoRotated(true);
        const el = containerRef.current as HTMLElement & { requestFullscreen?: () => Promise<void> } | null;
        const tryLock = () => {
          try { (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.("landscape").catch(() => {}); } catch { /* ignore */ }
        };
        if (el?.requestFullscreen) el.requestFullscreen().then(tryLock).catch(tryLock);
        else tryLock();
      }
    };

    // Distinguishes "source busy / temporarily unavailable" (retry the SAME
    // stream after a short backoff) from a genuinely broken URL (step quality).
    // Probe the active candidate so error recovery never sends video bytes
    // through Supabase.
    const probeSource = async (): Promise<number | null> => {
      try {
        const probeUrl = candidates[srcIdxRef.current];
        if (!probeUrl) return null;
        const res = await fetch(probeUrl, { headers: { Range: "bytes=0-1" } });
        return res.status;
      } catch {
        return null;
      }
    };

    // Retry a transient media-proxy error before switching to the raw source.
    let directRetries = 0;

    const handleError = () => {
      void (async () => {
        if (srcIdxRef.current === 0 && candidates.length > 1 && directRetries < 2) {
          directRetries += 1;
          setStatus("loading");
          setStarted(false);
          setErrorMsg("");
          retryTimerRef.current = window.setTimeout(() => {
            const v = videoRef.current;
            if (!v) return;
            v.src = withResume(candidates[0]);
            try { v.load(); } catch { /* ignore */ }
          }, 1200 * directRetries);
          return;
        }

        // Signed source links are short-lived; refresh once before changing
        // source when the active media URL fails.
        const activeSrc = activeOnlineSourceRef.current;
        if (srcIdxRef.current === 0 && activeSrc && streamRefreshAttemptsRef.current < 1) {
          streamRefreshAttemptsRef.current += 1;
          setStatus("loading");
          setStarted(false);
          setErrorMsg("");
          plexhd.clearVidSource(activeSrc.detailPath, activeSrc.season, activeSrc.episode);
          void loadSources({ forceRefresh: true });
          return;
        }

        // Direct upstream URL still failing (blocked / CORS / expired) — retry
        // the same quality through our proxy before touching anything else.
        if (srcIdxRef.current < candidates.length - 1) {
          srcIdxRef.current += 1;
          const v = videoRef.current;
          if (v) {
            setStatus("loading");
            setStarted(false);
            v.src = withResume(candidates[srcIdxRef.current]);
            try { v.load(); } catch { /* ignore */ }
          }
          return;
        }



        const code = await probeSource();
        if (cancelledRef.current) return;

        // Upstream is throttling or temporarily down — waiting works, switching
        // quality does not (every mirror shares the same limit).
        if ((code === 429 || code === 503) && busyRetriesRef.current < 3) {
          busyRetriesRef.current += 1;
          setStatus("loading");
          setStarted(false);
          setErrorMsg("");
          const delay = 2000 * busyRetriesRef.current;
          retryTimerRef.current = window.setTimeout(() => {
            const v = videoRef.current;
            if (!v) return;
            // Retry from the direct source again — the throttle is per-IP and
            // the viewer's own connection is usually not the one limited.
            srcIdxRef.current = 0;
            v.src = withResume(candidates[0]);
            try { v.load(); } catch { /* ignore */ }
          }, delay);
          return;
        }
        if (code === 429 || code === 503) {
          setStatus("error");
          setErrorMsg(SOURCE_UNAVAILABLE_MESSAGE);
          return;
        }


        // First: try the next available quality (usually a different mirror URL).
        if (qualityIdx < streams.length - 1) {
          setQualityIdx((i) => i + 1);
          return;
        }
        // All qualities exhausted — refresh the vid-source once in case URLs went stale.
        const active = activeOnlineSourceRef.current;
        if (active && streamRefreshAttemptsRef.current < 1) {
          streamRefreshAttemptsRef.current += 1;
          plexhd.clearVidSource(active.detailPath, active.season, active.episode);
          void loadSources({ forceRefresh: true });
          return;
        }

        setStatus("error");
        setErrorMsg(SOURCE_UNAVAILABLE_MESSAGE);
      })();
    };


    video.addEventListener("canplay", handleCanPlay);
    video.addEventListener("error", handleError);

    // Frequent + resilient progress persistence so an app-exit resumes cleanly.
    let lastSave = 0;
    const persist = () => {
      if (!video.duration || Number.isNaN(video.duration)) return;
      saveProgressToStore(tmdbId, type, season, episode, video.currentTime, video.duration);
    };
    const handleTimeUpdate = () => {
      const now = Date.now();
      if (now - lastSave < 3000) return;
      lastSave = now;
      persist();
    };
    const handlePause = () => persist();
    const handleVisibility = () => { if (document.visibilityState === "hidden") persist(); };
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("pause", handlePause);
    window.addEventListener("pagehide", persist);
    window.addEventListener("beforeunload", persist);
    document.addEventListener("visibilitychange", handleVisibility);

    // Use Media Fragment for native, stutter-free start position (works for MP4 and native HLS).
    const withResume = (u: string) => (resumeTime && !isHls ? `${u}#t=${resumeTime}` : u);

    if (isHls) {
      // Direct upstream first: bytes then flow source -> viewer and never
      // touch Supabase. The dedicated media proxy handles sources that refuse
      // direct cross-origin playback.
      const playHls = (idx: number) => {
        srcIdxRef.current = idx;
        const src = candidates[idx];
        if (!src) return;
        if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null; }
        if (video.canPlayType("application/vnd.apple.mpegurl")) {
          video.src = resumeTime ? `${src}#t=${resumeTime}` : src;
          try { video.load(); } catch { /* ignore */ }
        } else if (Hls.isSupported()) {
          // Larger buffer = fewer stalls on flaky mobile networks.
          const hls = new Hls({
            maxBufferLength: 60,
            maxMaxBufferLength: 120,
            backBufferLength: 30,
            startPosition: resumeTime || -1,
            lowLatencyMode: false,
          });
          hlsRef.current = hls;
          hls.loadSource(src);
          hls.attachMedia(video);
          hls.on(Hls.Events.ERROR, (_e, data) => {
            if (!data.fatal) return;
            if (idx < candidates.length - 1) { playHls(idx + 1); return; }
            handleError();
          });
        } else {
          video.src = src;
        }
      };
      playHls(0);
    } else {
      video.src = withResume(candidates[0]);
    }



    return () => {
      cancelledRef.current = true;
      if (retryTimerRef.current) { window.clearTimeout(retryTimerRef.current); retryTimerRef.current = null; }
      persist();
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("error", handleError);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("pause", handlePause);
      window.removeEventListener("pagehide", persist);
      window.removeEventListener("beforeunload", persist);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [streams, qualityIdx, autoRotated, tmdbId, type, season, episode, isOfflineMovie, offlineWebPath, loadSources, allowTitlePlayback]);


  // Attach subtitle track. Prefer externally-controlled URL (parent-managed
  // subtitle picker with blob URLs from converted SRT) so switching languages
  // works instantly without reloading the video.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    Array.from(video.querySelectorAll("track")).forEach((t) => t.remove());

    const externalUrl = selectedCaptionUrl;
    let url: string | null = null;
    let label = "Subtitles";
    let srclang = "en";

    if (externalUrl !== undefined) {
      if (externalUrl === null) return;
      url = externalUrl;
      const match = captions.find((c) => c.url === externalUrl);
      if (match) { label = match.lanName || match.lan; srclang = match.lan || "en"; }
    } else {
      if (captionIdx < 0 || !captions[captionIdx]) return;
      const c = captions[captionIdx];
      url = c.url;
      label = c.lanName || c.lan;
      srclang = c.lan;
    }
    if (!url) return;

    let cancelled = false;
    let blobUrl: string | null = null;
    let track: HTMLTrackElement | null = null;

    const forceShow = () => {
      if (video.textTracks?.[0]) video.textTracks[0].mode = "showing";
    };

    // Cross-origin caption URLs often fail to render via <track> due to CORS.
    // Fetch the caption text, convert SRT→VTT if needed, and attach as a
    // same-origin blob URL so native captions always draw on screen.
    (async () => {
      try {
        const res = await fetch(url!, { credentials: "omit" });
        if (!res.ok) throw new Error(`caption fetch ${res.status}`);
        let text = await res.text();
        const isVtt = /^\s*WEBVTT/i.test(text) || /\.vtt(\?|$)/i.test(url!);
        if (!isVtt) {
          // Minimal SRT→VTT: header + replace comma decimal with dot.
          text = "WEBVTT\n\n" + text.replace(/\r+/g, "").replace(/(\d\d:\d\d:\d\d),(\d{3})/g, "$1.$2");
        } else if (!/^\s*WEBVTT/i.test(text)) {
          text = "WEBVTT\n\n" + text;
        }
        if (cancelled) return;
        const blob = new Blob([text], { type: "text/vtt" });
        blobUrl = URL.createObjectURL(blob);
        track = document.createElement("track");
        track.kind = "subtitles";
        track.label = label;
        track.srclang = srclang;
        track.src = blobUrl;
        track.default = true;
        video.appendChild(track);
        setTimeout(forceShow, 30);
        track.addEventListener("load", forceShow);
      } catch {
        // Fallback: attach the raw URL and hope CORS works.
        if (cancelled) return;
        track = document.createElement("track");
        track.kind = "subtitles";
        track.label = label;
        track.srclang = srclang;
        track.src = url!;
        track.default = true;
        video.appendChild(track);
        setTimeout(forceShow, 30);
        track.addEventListener("load", forceShow);
      }
    })();

    return () => {
      cancelled = true;
      if (track) track.remove();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [captionIdx, captions, qualityIdx, selectedCaptionUrl]);


  // ---- Native Picture-in-Picture (Android WebView) ----
  // WebView has no HTML5 requestPictureInPicture(), so use Android's native
  // PiP. While native PiP is active we add a body class so the app chrome
  // (nav / bottom bar / banners) is hidden and only the video floats.
  const [nativePipActive, setNativePipActive] = useState(false);

  useEffect(() => {
    const apply = (active: boolean) => {
      setNativePipActive(active);
      document.body.classList.toggle("iblix-pip-active", active);
      if (active) void enterImmersive();
      else if (!document.fullscreenElement) void exitImmersive();
    };
    const unwatch = watchNativePip(apply);
    return () => {
      unwatch();
      document.body.classList.remove("iblix-pip-active");
      if (!document.fullscreenElement) void exitImmersive();
    };
  }, []);

  const toggleNativePip = useCallback(async () => {
    if (nativePipActive) {
      await exitNativePip();
      return;
    }
    const ok = await enterNativePip();
    if (!ok) {
      // Fall back to HTML5 PiP (desktop Chrome / Safari).
      const v = videoRef.current as HTMLVideoElement & { requestPictureInPicture?: () => Promise<void>; webkitSetPresentationMode?: (m: string) => void };
      if (v?.requestPictureInPicture) await v.requestPictureInPicture();
      else if (v?.webkitSetPresentationMode) v.webkitSetPresentationMode("picture-in-picture");
    }
  }, [nativePipActive]);


  // Auto-Picture-in-Picture: when the tab is hidden while playing (user
  // switches apps or navigates away), request PiP so playback continues in
  // a floating window. Uses native PiP on Android, HTML5 elsewhere.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const enterPip = async () => {
      try {
        if (video.paused || video.ended || video.readyState < 2) return;
        const doc: any = document;
        if (doc.pictureInPictureElement) return;
        if (Capacitor.isNativePlatform()) {
          await enterNativePip();
        } else {
          const anyVideo: any = video;
          if (typeof anyVideo.requestPictureInPicture === "function") {
            await anyVideo.requestPictureInPicture();
          } else if (typeof anyVideo.webkitSetPresentationMode === "function") {
            anyVideo.webkitSetPresentationMode("picture-in-picture");
          }
        }
      } catch { /* user gesture may be required; ignore */ }
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") void enterPip();
    };

    document.addEventListener("visibilitychange", onVisibility);
    // "Auto-PiP" hint: some browsers only allow auto-PiP after this attribute.
    try { video.setAttribute("autopictureinpicture", ""); } catch { /* ignore */ }
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);





  // Custom controls: sync play state / time / buffered.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onTime = () => { if (!scrubbing) setCurrentTime(v.currentTime); };
    const onDur = () => setDuration(v.duration || 0);
    const onProgress = () => {
      try {
        if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1));
      } catch { /* ignore */ }
    };
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("durationchange", onDur);
    v.addEventListener("loadedmetadata", onDur);
    v.addEventListener("progress", onProgress);
    return () => {
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("durationchange", onDur);
      v.removeEventListener("loadedmetadata", onDur);
      v.removeEventListener("progress", onProgress);
    };
  }, [scrubbing]);

  // Keep controls visible until playback actually starts, then auto-hide.
  const firstPlayHandledRef = useRef(false);
  useEffect(() => {
    if (isPlaying && !firstPlayHandledRef.current) {
      firstPlayHandledRef.current = true;
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = window.setTimeout(() => setControlsVisible(false), 2500);
    }
    if (!isPlaying) setControlsVisible(true);
  }, [isPlaying]);

  // Reset Up Next when episode/source changes.
  useEffect(() => {
    setUpNextVisible(false);
    setUpNextDismissed(false);
    setUpNextCountdown(10);
  }, [tmdbId, season, episode]);

  // Show Up Next in the last 20s of an episode.
  useEffect(() => {
    if (type !== "tv" || !nextEpisode || upNextDismissed) return;
    if (!duration || duration < 30) return;
    const remaining = duration - currentTime;
    if (remaining > 0 && remaining <= 20) {
      if (!upNextVisible) setUpNextVisible(true);
    } else if (remaining > 20 && upNextVisible) {
      setUpNextVisible(false);
    }
  }, [currentTime, duration, type, nextEpisode, upNextVisible, upNextDismissed]);

  // Auto-advance on ended.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onEnded = () => {
      if (type === "tv" && nextEpisode && onPlayNext && !upNextDismissed) {
        onPlayNext();
      }
    };
    v.addEventListener("ended", onEnded);
    return () => v.removeEventListener("ended", onEnded);
  }, [type, nextEpisode, onPlayNext, upNextDismissed]);

  // Countdown when Up Next visible.
  useEffect(() => {
    if (!upNextVisible) return;
    setUpNextCountdown(10);
    const id = window.setInterval(() => {
      setUpNextCountdown((c) => {
        if (c <= 1) {
          window.clearInterval(id);
          if (onPlayNext && !upNextDismissed) onPlayNext();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [upNextVisible, onPlayNext, upNextDismissed]);


  const currentQuality = streams[qualityIdx]?.quality;
  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (buffered / duration) * 100) : 0;
  const fit = FIT_MODES[fitIdx];

  return (
    <div
      ref={containerRef}
      onClick={revealControls}
      className="keep-dark group relative w-full aspect-video overflow-hidden bg-black select-none"
    >
      <video
        ref={videoRef}
        className={`absolute inset-0 h-full w-full bg-black ${fit.cls}`}
        style={{ accentColor: "hsl(var(--primary))", colorScheme: "dark" }}
        playsInline
        preload="auto"
        controlsList="nodownload noremoteplayback noplaybackrate"
        disablePictureInPicture={false}
        onClick={(e) => { e.stopPropagation(); revealControls(); }}
        onPlaying={() => { setStarted(true); setBuffering(false); }}
        onTimeUpdate={(e) => { if (e.currentTarget.currentTime > 0) setStarted(true); }}
        onWaiting={() => setBuffering(true)}
        onCanPlay={() => setBuffering(false)}
        onSeeking={() => setBuffering(true)}
        onSeeked={() => setBuffering(false)}
      />

      {/* Trailer layer — plays until the user taps Play on the page. */}
      {trailerActive && (
        <div className="absolute inset-0 z-[45] bg-black">
          <video
            ref={trailerVideoRef}
            src={trailerUrl || undefined}
            className={`absolute inset-0 h-full w-full object-contain bg-black ${
              trailerStarted ? "opacity-100" : "opacity-0"
            }`}
            autoPlay
            playsInline
            controls={false}
            poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
            onPlay={() => setTrailerStarted(true)}
            onPlaying={() => setTrailerStarted(true)}
            onLoadedData={(e) => { if (!e.currentTarget.paused) setTrailerStarted(true); }}
            onTimeUpdate={(e) => { if (e.currentTarget.currentTime > 0) setTrailerStarted(true); }}
            onEnded={() => {
              setTrailerDone(true);
              onTrailerEnded?.();
            }}
            onError={() => {
              setTrailerDone(true);
              onTrailerEnded?.();
            }}
          />
          {!trailerStarted && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black">
              <span className="block h-16 w-16 rounded-full border-[5px] border-white/15 border-t-primary animate-spin" />
            </div>
          )}
          {trailerStarted && (
            <span className="absolute left-3 top-3 text-[10px] font-black uppercase tracking-[0.2em] text-white/90">
              Trailer
            </span>
          )}
        </div>
      )}


      {/* Netflix-style gradient scrims */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-300 ${
          controlsVisible && !locked ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 25%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.75) 100%)",
        }}
      />


      {/* Solid cover until the movie actually starts rendering frames — hides
          the WebView's default play placeholder. */}
      {status !== "error" && !started && !trailerActive && (
        <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden bg-black">
          {posterUrl && (
            <>
              <img src={posterUrl} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-black/40" />
            </>
          )}
        </div>
      )}

      {/* Spinner — visible while sources load, while the first frames are
          still coming in, and on any mid-playback buffering stall. */}
      {status !== "error" && !trailerActive && (status === "loading" || !started || buffering) && (
        <div className="pointer-events-none absolute inset-0 z-[35] flex items-center justify-center">
          <span className="block h-16 w-16 rounded-full border-[5px] border-white/15 border-t-primary animate-spin" />
        </div>
      )}


      {/* Playback failure — persistent, dismissable retry surface. */}
      {status === "error" && (
        <div className="absolute inset-0 z-[45] flex flex-col items-center justify-center gap-3 bg-black/80 px-6 text-center">
          <AlertTriangle className="h-10 w-10 text-primary" />
          <p className="text-sm text-white/90">{errorMsg || GENERIC_ERROR_MESSAGE}</p>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); void loadSources({ forceRefresh: true }); }}
            className="mt-1 inline-flex items-center gap-2 rounded-[3px] bg-primary px-5 py-2.5 text-sm font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      )}


      {/* Lock overlay: blocks taps but never pauses playback. */}
      {locked && (
        <div
          className="absolute inset-0 z-40 bg-transparent"
          onClick={(e) => { e.stopPropagation(); revealControls(); }}
          aria-label="Screen locked"
        />
      )}

      {/* Top controls — Lock (right). Seasons live below the player. */}


      <div
        data-player-chrome
        className={`absolute right-2 top-2 z-50 flex gap-2 transition-opacity duration-300 ${
          controlsVisible ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setLocked((v) => !v); revealControls(); }}
          className={PILL}
          aria-label={locked ? "Unlock screen" : "Lock screen"}
        >
          {locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
          <span className="text-xs font-bold">{locked ? "Locked" : "Lock"}</span>
        </button>

      </div>




      <AnimatePresence>
        {menuOpen && !locked && (
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-20 right-2 z-50 bg-card border border-border rounded-lg shadow-xl overflow-hidden min-w-[180px] max-h-[60%] overflow-y-auto"
          >
            <div className="p-1">
              <p className="text-[10px] text-muted-foreground px-2 py-1 uppercase tracking-wider font-bold">
                {menuOpen === "quality" ? "Quality" : "Subtitles"}
              </p>
              {menuOpen === "quality" && streams.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => { setQualityIdx(i); setMenuOpen(null); }}
                  className={`w-full text-left text-sm px-3 py-2 rounded-lg transition-colors ${
                    i === qualityIdx ? "bg-primary/20 text-primary font-bold" : "text-foreground hover:bg-accent"
                  }`}
                >
                  {s.quality}p {s.sizeMB ? <span className="text-xs text-muted-foreground">({s.sizeMB} MB)</span> : null}
                </button>
              ))}
              {menuOpen === "subtitle" && (
                <>
                  <button
                    onClick={() => { setCaptionIdx(-1); setMenuOpen(null); }}
                    className={`w-full text-left text-sm px-3 py-2 rounded-lg transition-colors ${
                      captionIdx === -1 ? "bg-primary/20 text-primary font-bold" : "text-foreground hover:bg-accent"
                    }`}
                  >Off</button>
                  {captions.map((c, i) => (
                    <div
                      key={c.id}
                      className={`flex items-stretch rounded-lg overflow-hidden ${
                        i === captionIdx ? "bg-primary/20" : "hover:bg-accent"
                      }`}
                    >
                      <button
                        onClick={() => { setCaptionIdx(i); setMenuOpen(null); }}
                        className={`flex-1 text-left text-sm px-3 py-2 transition-colors ${
                          i === captionIdx ? "text-primary font-bold" : "text-foreground"
                        }`}
                      >
                        {c.lanName || c.lan}
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); void downloadCaption(c); }}
                        className="px-2.5 flex items-center text-muted-foreground hover:text-primary"
                        aria-label={`Download ${c.lanName || c.lan} subtitles`}
                        title="Download subtitle"
                      >
                        <DownloadIcon className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>




      {/* Up Next panel */}
      <AnimatePresence>
        {upNextVisible && nextEpisode && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-16 right-3 sm:bottom-20 sm:right-6 z-50 w-[min(92%,360px)] rounded-[3px] bg-black/85 border border-white/10 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex gap-3 p-3">
              <div className="flex-shrink-0 w-24 aspect-video rounded-lg overflow-hidden bg-white/10">
                {nextEpisode.still ? (
                  <img src={nextEpisode.still} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-white/40">
                    <Play className="h-6 w-6" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">Up Next</p>
                <p className="text-sm font-bold text-white truncate">
                  S{nextEpisode.season}·E{nextEpisode.episode}{nextEpisode.name ? ` · ${nextEpisode.name}` : ""}
                </p>
                <p className="text-[11px] text-white/60 line-clamp-2 mt-0.5">
                  {nextEpisode.overview || "Continue watching"}
                </p>
              </div>
            </div>
            <div className="flex border-t border-white/10">
              <button
                type="button"
                onClick={() => { setUpNextDismissed(true); setUpNextVisible(false); }}
                className="flex-1 py-2.5 text-xs font-bold text-white/70 hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => { if (onPlayNext) onPlayNext(); }}
                className="flex-1 py-2.5 text-xs font-black uppercase tracking-wider bg-primary text-primary-foreground hover:bg-primary/90 transition-colors flex items-center justify-center gap-1.5"
              >
                <Play className="h-3.5 w-3.5 fill-current" strokeWidth={0} />
                Play Next{upNextCountdown > 0 ? ` · ${upNextCountdown}s` : ""}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom scrubber (Netflix-style) */}
      {!locked && (
        <div
          data-player-chrome
          className={`absolute inset-x-0 bottom-0 z-40 px-3 sm:px-6 pb-3 sm:pb-4 transition-opacity duration-300 ${
            controlsVisible ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Track */}
          <div className="relative flex items-center h-6 group/scrub cursor-pointer">
            {/* Buffered */}
            <div className="absolute inset-x-0 h-[3px] rounded-full bg-white/25 overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-white/40"
                style={{ width: `${bufferedPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-primary"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {/* Thumb */}
            <div
              className="absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_0_4px_hsl(var(--primary)/0.25)] transition-transform group-hover/scrub:scale-125"
              style={{ left: `${progressPct}%` }}
            />
            {/* Range input over the top for input handling */}
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={currentTime}
              onChange={(e) => {
                const t = Number(e.target.value);
                setCurrentTime(t);
                if (!scrubbing) setScrubbing(true);
              }}
              onPointerDown={() => setScrubbing(true)}
              onPointerUp={(e) => {
                const t = Number((e.target as HTMLInputElement).value);
                const v = videoRef.current;
                if (v) v.currentTime = t;
                setScrubbing(false);
                revealControls();
              }}
              onTouchEnd={(e) => {
                const t = Number((e.target as HTMLInputElement).value);
                const v = videoRef.current;
                if (v) v.currentTime = t;
                setScrubbing(false);
              }}
              className="absolute inset-x-0 h-6 w-full cursor-pointer opacity-0"
              aria-label="Seek"
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] sm:text-xs font-semibold text-white/90 tabular-nums">
            <span>{fmt(currentTime)}</span>
            <span>-{fmt(Math.max(0, (duration || 0) - currentTime))}</span>
          </div>

          {/* TV-style control row — left aligned pills (5 key controls) */}
          <div className="mt-2 flex items-center gap-2 overflow-x-auto scrollbar-hide">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); togglePlay(); }}
              className={`${PILL} !px-2.5`}
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying
                ? <Pause className="h-5 w-5 fill-current" strokeWidth={0} />
                : <Play className="h-5 w-5 fill-current" strokeWidth={0} />}
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); skip(-10); }}
              className={`${PILL} !px-2.5`}
              aria-label="Rewind 10 seconds"
            >
              <RotateCcw className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); skip(10); }}
              className={`${PILL} !px-2.5`}
              aria-label="Forward 10 seconds"
            >
              <RotateCw className="h-[18px] w-[18px]" />
            </button>
            {streams.length > 0 && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setMenuOpen(menuOpen === "quality" ? null : "quality"); }}
                className={PILL}
                aria-label="Quality"
              >
                <Settings2 className="h-4 w-4" />
                <span className="text-xs font-bold">{currentQuality ? `${currentQuality}p` : "Auto"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setFitIdx((i) => (i + 1) % FIT_MODES.length); }}
              className={PILL}
              aria-label={`Aspect ratio: ${fit.label}`}
            >
              <Ratio className="h-4 w-4" />
              <span className="text-xs font-bold">{fit.label}</span>
            </button>
            <button
              type="button"
              onClick={async (e) => {
                e.stopPropagation();
                if (Capacitor.isNativePlatform()) {
                  await toggleNativePip();
                  return;
                }
                const v = videoRef.current;
                if (!v) return;
                try {
                  const doc = document as Document & { pictureInPictureElement?: Element; exitPictureInPicture?: () => Promise<void> };
                  if (doc.pictureInPictureElement) await doc.exitPictureInPicture?.();
                  else await (v as HTMLVideoElement & { requestPictureInPicture?: () => Promise<void> }).requestPictureInPicture?.();
                } catch { /* ignore */ }
              }}
              aria-label="Picture in picture"
              className={PILL}
            >
              <PictureInPicture2 className="h-4 w-4" />
              <span className="text-xs font-bold">PiP</span>
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); void toggleRotate(); }}
              aria-label={isLandscapeLocked ? "Rotate to portrait" : "Rotate to landscape"}
              className={PILL}
            >
              <Smartphone className={`h-4 w-4 ${isLandscapeLocked ? "rotate-90" : ""}`} />
              <span className="text-xs font-bold">Rotate</span>
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); void toggleFullscreen(); }}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              className={PILL}
            >
              {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
              <span className="text-xs font-bold">{isFullscreen ? "Exit" : "Full"}</span>
            </button>
          </div>

        </div>
      )}
    </div>

  );
};

export default VideoPlayer;
