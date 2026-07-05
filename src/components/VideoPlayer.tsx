import { Capacitor } from "@capacitor/core";
import { getOfflineMovie } from "@/services/offline";
import { useEffect, useRef, useState, useCallback } from "react";
import Hls from "hls.js";
import { AlertTriangle, Lock, Unlock, RefreshCw, Settings2, Subtitles, PictureInPicture2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { plexhd, type PlexHDStream, type PlexHDCaption } from "@/services/plexhd";
import { getSavedProgress, saveProgressToStore } from "@/hooks/use-watchlist";

interface VideoPlayerProps {
  tmdbId: number;
  type: "movie" | "tv";
  title: string;
  year?: string;
  season?: number;
  episode?: number;
  onSourcesResolved?: (sources: PlexHDStream[], captions: PlexHDCaption[]) => void;
}

/**
 * Native HLS/MP4 player backed by PlexHD via the plexhd-proxy edge function.
 * - Auto-resolves PlexHD detailPath from the TMDB title.
 * - Quality selector from stream[].
 * - Subtitle selector from caption[].
 * - Auto-fallback to the next lower quality on failure.
 * - Optional lock overlay that blocks touches without pausing playback.
 */
const VideoPlayer = ({
  tmdbId, type, title, year, season = 0, episode = 0, onSourcesResolved,
}: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const resumeAppliedRef = useRef(false);
  const playAfterSeekRef = useRef(false);

  const [streams, setStreams] = useState<PlexHDStream[]>([]);
  const [captions, setCaptions] = useState<PlexHDCaption[]>([]);
  const [qualityIdx, setQualityIdx] = useState(0);
  const [captionIdx, setCaptionIdx] = useState<number>(-1);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [locked, setLocked] = useState(false);
  const [menuOpen, setMenuOpen] = useState<null | "quality" | "subtitle">(null);
  const [autoRotated, setAutoRotated] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimerRef = useRef<number | null>(null);
const [offlineWebPath, setOfflineWebPath] = useState<string | null>(null);
const [isOfflineMovie, setIsOfflineMovie] = useState(false);
  const revealControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => setControlsVisible(false), 3500);
  }, []);

  const loadSources = useCallback(async () => {
    setStatus("loading");
    setErrorMsg("");
    resumeAppliedRef.current = false;
    playAfterSeekRef.current = false;
const offlineMovie = getOfflineMovie(tmdbId);

if (offlineMovie) {
  const video = videoRef.current;

  if (video && offlineMovie.localPath) {
    video.src = Capacitor.convertFileSrc(offlineMovie.localPath);
    const saved = getSavedProgress(tmdbId, type, season, episode);
    const resumeTime = saved?.time && saved.time > 5 && (!saved.duration || saved.time < saved.duration - 15)
      ? saved.time
      : 0;
    const startOfflinePlayback = () => {
      setStatus("ready");
      video.play().catch(() => {});
    };
    const applyOfflineResume = () => {
      if (resumeAppliedRef.current || !resumeTime) {
        startOfflinePlayback();
        return;
      }
      resumeAppliedRef.current = true;
      playAfterSeekRef.current = true;
      video.currentTime = resumeTime;
    };

    video.addEventListener("loadedmetadata", applyOfflineResume, { once: true });
    video.addEventListener("seeked", startOfflinePlayback, { once: true });
    video.addEventListener("canplay", () => {
      if (!playAfterSeekRef.current) startOfflinePlayback();
    }, { once: true });
    return;
  }
}
    // ---------- Check for offline copy first ----------
const safe = title
  .replace(/[^\w\s-]+/g, "")
  .trim()
  .replace(/\s+/g, "_");

const epSeg =
  type === "tv"
    ? `_S${season}E${episode}`
    : "";

const filename = `${safe}${epSeg}_1080p.mp4`;

// (offline movie handled above via getOfflineMovie)

    try {
      const resolved = await plexhd.resolveDetailPath(title, year, type);
      if (!resolved) {
        setStatus("error");
        setErrorMsg("No PlexHD match found for this title.");
        return;
      }
      const seaArg = type === "tv" ? season : 0;
      const epsArg = type === "tv" ? episode : 0;
      const src = await plexhd.vidSource(resolved.detailPath, seaArg, epsArg);
      if (!src.stream?.length) {
        setStatus("error");
        setErrorMsg("Stream unavailable for this title.");
        return;
      }
      // Sort by quality descending, pick highest first.
      const sorted = [...src.stream].sort((a, b) => b.quality - a.quality);
      setStreams(sorted);
      setCaptions(src.caption ?? []);
      // Default to English subtitle when present.
      const enIdx = (src.caption ?? []).findIndex((c) => c.lan?.toLowerCase().startsWith("en"));
      setCaptionIdx(enIdx);
      setQualityIdx(0);
      onSourcesResolved?.(sorted, src.caption ?? []);
    } catch (e) {
      setStatus("error");
      setErrorMsg(e instanceof Error ? e.message : "Failed to load stream");
    }
  }, [title, year, type, season, episode, onSourcesResolved]);

  useEffect(() => { void loadSources(); }, [loadSources]);

  // Attach current stream to the <video>.
  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    // -------- OFFLINE PLAYBACK --------
    if (isOfflineMovie && offlineWebPath) {
        if (hlsRef.current) {
            hlsRef.current.destroy();
            hlsRef.current = null;
        }

        video.src = offlineWebPath;

        video.oncanplay = () => {
            setStatus("ready");
            video.play().catch(() => {});
        };

        return;
    }

    const current = streams[qualityIdx];

    if (!current) return;

    // Clean up any previous hls instance.
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHls = /\.m3u8(\?|$)/i.test(current.url);

    const handleCanPlay = () => {
      setStatus("ready");
      if (!playAfterSeekRef.current) video.play().catch(() => {});
      if (!autoRotated) {
        setAutoRotated(true);
        // Auto-hide controls a moment after playback starts; user can tap to reveal.
        window.setTimeout(() => setControlsVisible(false), 1800);
        const el = containerRef.current as HTMLElement & { requestFullscreen?: () => Promise<void> } | null;
        const tryLock = () => {
          try { (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.("landscape").catch(() => {}); } catch { /* ignore */ }
        };
        if (el?.requestFullscreen) el.requestFullscreen().then(tryLock).catch(tryLock);
        else tryLock();
      }
    };

    const applyResumePosition = () => {
      if (resumeAppliedRef.current) return;
      resumeAppliedRef.current = true;

      // Resume from saved position once only. Re-seeking on every canplay/buffer event
      // causes choppy playback and audible scratching on some Android/WebView players.
      const saved = getSavedProgress(tmdbId, type, season, episode);
      if (saved?.time && saved.time > 5 && (!saved.duration || saved.time < saved.duration - 15)) {
        try {
          playAfterSeekRef.current = true;
          video.currentTime = saved.time;
        } catch {
          playAfterSeekRef.current = false;
        }
      }
    };

    const handleSeeked = () => {
      if (!playAfterSeekRef.current) return;
      playAfterSeekRef.current = false;
      setStatus("ready");
      video.play().catch(() => {});
    };

    const handleError = () => {
      // Try next lower quality automatically.
      if (qualityIdx < streams.length - 1) {
        setQualityIdx((i) => i + 1);
      } else {
        setStatus("error");
        setErrorMsg("Playback failed on all qualities.");
      }
    };

    video.addEventListener("canplay", handleCanPlay);
    video.addEventListener("loadedmetadata", applyResumePosition, { once: true });
    video.addEventListener("seeked", handleSeeked);
    video.addEventListener("error", handleError);

    // Throttled progress persistence (every ~5s) + on pause/unload.
    let lastSave = 0;
    const persist = () => {
      if (!video.duration || Number.isNaN(video.duration)) return;
      saveProgressToStore(tmdbId, type, season, episode, video.currentTime, video.duration);
    };
    const handleTimeUpdate = () => {
      const now = Date.now();
      if (now - lastSave < 5000) return;
      lastSave = now;
      persist();
    };
    const handlePause = () => persist();
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("pause", handlePause);
    window.addEventListener("beforeunload", persist);

    if (isHls) {
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = current.url;
      } else if (Hls.isSupported()) {
        const hls = new Hls({ maxBufferLength: 30 });
        hlsRef.current = hls;
        hls.loadSource(current.url);
        hls.attachMedia(video);
        hls.on(Hls.Events.ERROR, (_e, data) => {
          if (data.fatal) handleError();
        });
      } else {
        video.src = current.url;
      }
    } else {
      video.src = current.url;
    }

    return () => {
      persist();
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("loadedmetadata", applyResumePosition);
      video.removeEventListener("seeked", handleSeeked);
      video.removeEventListener("error", handleError);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("pause", handlePause);
      window.removeEventListener("beforeunload", persist);
    };
  }, [streams, qualityIdx, autoRotated, tmdbId, type, season, episode]);

  // Attach subtitle track (WebVTT/SRT proxied through edge fn).
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    // Remove existing tracks (element re-created on stream change; this handles switching within same stream).
    Array.from(video.querySelectorAll("track")).forEach((t) => t.remove());
    if (captionIdx < 0 || !captions[captionIdx]) return;
    const c = captions[captionIdx];
    const track = document.createElement("track");
    track.kind = "subtitles";
    track.label = c.lanName || c.lan;
    track.srclang = c.lan;
    track.src = c.url;
    track.default = true;
    video.appendChild(track);
    // Force show.
    setTimeout(() => {
      if (video.textTracks?.[0]) video.textTracks[0].mode = "showing";
    }, 50);
  }, [captionIdx, captions, qualityIdx]);

  const currentQuality = streams[qualityIdx]?.quality;

  return (
    <div
      ref={containerRef}
      onClick={revealControls}
      className="group relative w-full aspect-video overflow-hidden border border-border bg-black"
    >
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full bg-black"
        style={{ accentColor: "hsl(var(--primary))", colorScheme: "dark" }}
        playsInline
        preload="metadata"
        controls={controlsVisible && !locked}
        controlsList="nodownload noremoteplayback noplaybackrate"
        disablePictureInPicture={false}
        crossOrigin="anonymous"
      />

      <AnimatePresence>
        {status === "loading" && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-background/95"
          >
            <span className="font-black tracking-tighter text-primary text-4xl drop-shadow-[0_0_20px_rgba(220,38,38,0.5)]">iBlix</span>
            <div className="h-8 w-8 rounded-full border-[3px] border-primary/25 border-t-primary animate-spin" />
            <p className="text-xs text-muted-foreground font-bold tracking-widest uppercase">Preparing stream…</p>
          </motion.div>
        )}
      </AnimatePresence>

      {status === "error" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-background px-4 text-center">
          <AlertTriangle className="h-10 w-10 text-destructive" />
          <p className="text-sm font-bold text-foreground">{errorMsg || "Playback error"}</p>
          <Button variant="outline" size="sm" className="gap-2" onClick={loadSources}>
            <RefreshCw className="h-4 w-4" /> Retry
          </Button>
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

      {/* Controls — auto-hide on play, reappear on tap */}
      <div
        className={`absolute right-2 top-2 z-50 flex gap-2 transition-opacity duration-300 ${
          controlsVisible ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setLocked((v) => !v); revealControls(); }}
          className="flex items-center gap-1 rounded-lg bg-background/90 backdrop-blur-md px-2.5 py-1.5 text-foreground border border-border transition-colors hover:bg-secondary"
          aria-label={locked ? "Unlock screen" : "Lock screen"}
        >
          {locked ? <Lock className="h-3.5 w-3.5 text-primary" /> : <Unlock className="h-3.5 w-3.5" />}
          <span className="text-xs font-bold">{locked ? "Locked" : "Lock"}</span>
        </button>
        {!locked && streams.length > 0 && (
          <button
            type="button"
            onClick={() => setMenuOpen(menuOpen === "quality" ? null : "quality")}
            className="flex items-center gap-1 rounded-lg bg-background/90 backdrop-blur-md px-2.5 py-1.5 text-foreground border border-border transition-colors hover:bg-secondary"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span className="text-xs font-bold">{currentQuality ? `${currentQuality}p` : "Auto"}</span>
          </button>
        )}
        {!locked && captions.length > 0 && (
          <button
            type="button"
            onClick={() => setMenuOpen(menuOpen === "subtitle" ? null : "subtitle")}
            className="flex items-center gap-1 rounded-lg bg-background/90 backdrop-blur-md px-2.5 py-1.5 text-foreground border border-border transition-colors hover:bg-secondary"
          >
            <Subtitles className="h-3.5 w-3.5" />
            <span className="text-xs font-bold">CC</span>
          </button>
        )}
        {!locked && (
          <button
            type="button"
            onClick={async () => {
              const v = videoRef.current;
              if (!v) return;
              try {
                const doc = document as Document & { pictureInPictureElement?: Element; exitPictureInPicture?: () => Promise<void> };
                if (doc.pictureInPictureElement) await doc.exitPictureInPicture?.();
                else await (v as HTMLVideoElement & { requestPictureInPicture?: () => Promise<void> }).requestPictureInPicture?.();
              } catch { /* ignore */ }
            }}
            aria-label="Picture in picture"
            className="flex items-center gap-1 rounded-lg bg-background/90 backdrop-blur-md px-2.5 py-1.5 text-foreground border border-border transition-colors hover:bg-secondary"
          >
            <PictureInPicture2 className="h-3.5 w-3.5" />
            <span className="text-xs font-bold">PiP</span>
          </button>
        )}
      </div>

      <AnimatePresence>
        {menuOpen && !locked && (
          <motion.div
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className="absolute top-12 right-2 z-50 bg-card border border-border rounded-lg shadow-xl overflow-hidden min-w-[180px] max-h-[70%] overflow-y-auto"
          >
            <div className="p-1">
              <p className="text-[10px] text-muted-foreground px-2 py-1 uppercase tracking-wider font-bold">
                {menuOpen === "quality" ? "Quality" : "Subtitles"}
              </p>
              {menuOpen === "quality" && streams.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => { setQualityIdx(i); setMenuOpen(null); }}
                  className={`w-full text-left text-sm px-3 py-2 rounded-md transition-colors ${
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
                    className={`w-full text-left text-sm px-3 py-2 rounded-md transition-colors ${
                      captionIdx === -1 ? "bg-primary/20 text-primary font-bold" : "text-foreground hover:bg-accent"
                    }`}
                  >Off</button>
                  {captions.map((c, i) => (
                    <button
                      key={c.id}
                      onClick={() => { setCaptionIdx(i); setMenuOpen(null); }}
                      className={`w-full text-left text-sm px-3 py-2 rounded-md transition-colors ${
                        i === captionIdx ? "bg-primary/20 text-primary font-bold" : "text-foreground hover:bg-accent"
                      }`}
                    >
                      {c.lanName || c.lan}
                    </button>
                  ))}
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VideoPlayer;
