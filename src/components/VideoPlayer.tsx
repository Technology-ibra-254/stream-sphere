import { useState, useEffect, useCallback, useRef } from "react";
import { AlertTriangle, RefreshCw, Server, Loader2, Lock, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

interface StreamProvider {
  name: string;
  displayName: string;
  getMovieUrl: (tmdbId: number) => string;
  getTVUrl: (tmdbId: number, season: number, episode: number) => string;
  disabled?: boolean;
}

// First provider supports autoplay+unmuted via query params; we append it for #1 (and harmlessly to others)
const STREAM_PROVIDERS: StreamProvider[] = [
  {
    name: "VidLink",
    displayName: "iBlix1",
    getMovieUrl: (id) =>
      `https://vidlink.pro/movie/${id}?autoplay=true&autonext=true&muted=false`,
    getTVUrl: (id, s, e) =>
      `https://vidlink.pro/tv/${id}/${s}/${e}?autoplay=true&autonext=true&muted=false`,
  },
  {
    name: "VidSrcCC",
    displayName: "iBlix2",
    getMovieUrl: (id) => `https://vidsrc.cc/v2/embed/movie/${id}?autoPlay=true`,
    getTVUrl: (id, s, e) => `https://vidsrc.cc/v2/embed/tv/${id}/${s}/${e}?autoPlay=true`,
  },
  {
    name: "AutoEmbed",
    displayName: "iBlix3",
    getMovieUrl: (id) => `https://player.autoembed.cc/embed/movie/${id}?autoplay=1`,
    getTVUrl: (id, s, e) => `https://player.autoembed.cc/embed/tv/${id}/${s}/${e}?autoplay=1`,
  },
];

const ACTIVE_PROVIDERS = STREAM_PROVIDERS.filter((p) => !p.disabled);
const FALLBACK_TIMEOUT_MS = 12000;
// Grace window after iframe load before we start judging stall (lets the embed boot + buffer)
const STALL_GRACE_MS = 15000;
// If no positive playback signal arrives within this window after grace, assume stuck and switch
const STALL_TIMEOUT_MS = 25000;

interface VideoPlayerProps {
  tmdbId: number;
  type: "movie" | "tv";
  season?: number;
  episode?: number;
}

const VideoPlayer = ({ tmdbId, type, season = 1, episode = 1 }: VideoPlayerProps) => {
  const [providerIndex, setProviderIndex] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showServerMenu, setShowServerMenu] = useState(false);
  const [iframeReady, setIframeReady] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const loadTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const isLoadingRef = useRef(true);
  const providerIndexRef = useRef(0);

  const provider = ACTIVE_PROVIDERS[providerIndex] ?? ACTIVE_PROVIDERS[0];
  const embedUrl =
    type === "movie"
      ? provider.getMovieUrl(tmdbId)
      : provider.getTVUrl(tmdbId, season, episode);

  const stallTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const handleFallback = useCallback(() => {
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
    if (stallTimeoutRef.current) clearTimeout(stallTimeoutRef.current);
    // Auto-switch runs even when locked — lock blocks UI taps, not background recovery
    const currentIndex = providerIndexRef.current;
    if (currentIndex < ACTIVE_PROVIDERS.length - 1) {
      setProviderIndex(currentIndex + 1);
    } else {
      isLoadingRef.current = false;
      setHasError(true);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { providerIndexRef.current = providerIndex; }, [providerIndex]);

  useEffect(() => {
    providerIndexRef.current = 0;
    setProviderIndex(0);
  }, [tmdbId, type, season, episode]);

  useEffect(() => {
    setHasError(false);
    setIsLoading(true);
    setIframeReady(false);
    setShowServerMenu(false);
    isLoadingRef.current = true;

    loadTimeoutRef.current = setTimeout(() => {
      if (isLoadingRef.current) handleFallback();
    }, FALLBACK_TIMEOUT_MS);

    return () => { if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current); };
  }, [providerIndex, tmdbId, type, season, episode, handleFallback]);

  const handleIframeLoad = useCallback(() => {
    isLoadingRef.current = false;
    setIsLoading(false);
    setIframeReady(true);
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
    armStallWatchdog();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------------------------------------------------------------------------
  // Stall detection — only switches when playback is actually stuck.
  //
  // Healthy signals (any one refreshes the watchdog):
  //   1. postMessage from the iframe (embed players post player events)
  //   2. navigator.mediaSession.playbackState === "playing" (set by the embed)
  //
  // The watchdog is paused while the tab is hidden (no false positives on idle
  // background tabs) and is fully reset on every provider/content change.
  // Lock is respected indirectly: auto-switch is a background recovery and
  // does not require user input, but the manual server menu stays gated.
  // ---------------------------------------------------------------------------
  const lastHealthySignalRef = useRef<number>(0);
  const stallCheckIntervalRef = useRef<ReturnType<typeof setInterval>>();
  const armedAtRef = useRef<number>(0);

  const clearStallWatchdog = useCallback(() => {
    if (stallTimeoutRef.current) {
      clearTimeout(stallTimeoutRef.current);
      stallTimeoutRef.current = undefined;
    }
    if (stallCheckIntervalRef.current) {
      clearInterval(stallCheckIntervalRef.current);
      stallCheckIntervalRef.current = undefined;
    }
  }, []);

  const markHealthy = useCallback(() => {
    lastHealthySignalRef.current = Date.now();
  }, []);

  function armStallWatchdog() {
    clearStallWatchdog();
    armedAtRef.current = Date.now();
    lastHealthySignalRef.current = 0;

    stallCheckIntervalRef.current = setInterval(() => {
      if (document.hidden) return; // pause while tab hidden
      const now = Date.now();
      const sinceArm = now - armedAtRef.current;
      if (sinceArm < STALL_GRACE_MS) return;

      try {
        if (
          typeof navigator !== "undefined" &&
          (navigator as any).mediaSession?.playbackState === "playing"
        ) {
          markHealthy();
          return;
        }
      } catch { /* ignore */ }

      const sinceHealthy = lastHealthySignalRef.current
        ? now - lastHealthySignalRef.current
        : sinceArm;

      if (sinceHealthy > STALL_TIMEOUT_MS) {
        clearStallWatchdog();
        if (providerIndexRef.current < ACTIVE_PROVIDERS.length - 1) {
          handleFallback();
        }
      }
    }, 2000);
  }

  // Listen for postMessage from the embed (any traffic == player is alive)
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!iframeReady) return;
      if (e.data == null) return;
      markHealthy();
    };
    const onVisibility = () => {
      // Returning to the tab → fresh grace window before judging again
      if (!document.hidden && iframeReady) armedAtRef.current = Date.now();
    };
    window.addEventListener("message", onMessage);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [iframeReady, markHealthy]);

  // Reset watchdog on every provider/content change
  useEffect(() => {
    return () => clearStallWatchdog();
  }, [providerIndex, tmdbId, type, season, episode, clearStallWatchdog]);

  const handleRetry = () => {
    providerIndexRef.current = 0;
    setProviderIndex(0);
    setHasError(false);
    setIsLoading(true);
    setIframeReady(false);
    setShowServerMenu(false);
    isLoadingRef.current = true;
  };

  const switchProvider = (index: number) => {
    if (isLocked) return;
    providerIndexRef.current = index;
    setProviderIndex(index);
    setShowServerMenu(false);
  };

  return (
    <div className="group relative w-full aspect-video overflow-hidden rounded-lg border border-border bg-background">
      <AnimatePresence>
        {isLoading && !hasError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-background"
          >
            <Loader2 className="h-10 w-10 text-primary animate-spin" />
            <p className="text-sm text-muted-foreground">
              Loading from <span className="font-bold text-foreground">{provider.displayName}</span>…
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {hasError ? (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-background px-4 text-center text-muted-foreground">
          <AlertTriangle className="h-10 w-10 text-destructive" />
          <p className="text-sm font-bold text-foreground">All streaming sources are unavailable right now.</p>
          <Button variant="outline" size="sm" className="gap-2" onClick={handleRetry}>
            <RefreshCw className="h-4 w-4" /> Retry All
          </Button>
        </div>
      ) : (
        <iframe
          key={`${type}-${tmdbId}-${season}-${episode}-${provider.name}`}
          src={embedUrl}
          title={`${type}-${tmdbId}-player`}
          className="absolute inset-0 h-full w-full bg-background"
          allowFullScreen
          referrerPolicy="no-referrer"
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          onLoad={handleIframeLoad}
          onError={handleFallback}
        />
      )}

      {/* Lock button — left side */}
      <div className="absolute left-2 top-1/2 -translate-y-1/2 z-40">
        <button
          type="button"
          onClick={() => setIsLocked((v) => !v)}
          aria-label={isLocked ? "Unlock player" : "Lock player"}
          className={`flex items-center justify-center rounded-full w-10 h-10 backdrop-blur-md border transition-all ${
            isLocked
              ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/40"
              : "bg-background/70 text-foreground border-border opacity-70 hover:opacity-100"
          }`}
        >
          {isLocked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
        </button>
      </div>

      {/* Lock overlay — captures taps to prevent navigation when locked */}
      {isLocked && (
        <div
          className="absolute inset-0 z-30"
          style={{ pointerEvents: "auto" }}
          onClick={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          aria-hidden
        >
          {/* Transparent — only blocks outside taps (the lock button itself is z-40) */}
        </div>
      )}

      {/* Server switch button */}
      {!isLocked && (
        <div className="absolute right-2 top-2 z-40 flex gap-2 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
          <button
            type="button"
            onClick={() => setShowServerMenu(!showServerMenu)}
            className="flex items-center gap-1 rounded-lg bg-background/90 backdrop-blur-md px-2.5 py-1.5 text-foreground border border-border transition-colors hover:bg-secondary"
          >
            <Server className="h-3.5 w-3.5" />
            <span className="text-xs font-bold">{provider.displayName}</span>
          </button>
        </div>
      )}

      <AnimatePresence>
        {showServerMenu && !isLocked && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-12 right-2 z-40 bg-card border border-border rounded-lg shadow-xl overflow-hidden min-w-[160px] max-h-[70%] overflow-y-auto"
          >
            <div className="p-1">
              <p className="text-[10px] text-muted-foreground px-2 py-1 uppercase tracking-wider font-bold">
                Switch Server
              </p>
              {ACTIVE_PROVIDERS.map((p, i) => (
                <button
                  key={p.name}
                  onClick={() => switchProvider(i)}
                  className={`w-full text-left text-sm px-3 py-2 rounded-md transition-colors flex items-center gap-2 ${
                    i === providerIndex
                      ? "bg-primary/20 text-primary font-bold"
                      : "text-foreground hover:bg-accent"
                  }`}
                >
                  <Server className="h-3.5 w-3.5" />
                  {p.displayName}
                  {i === providerIndex && (
                    <span className="ml-auto text-[10px] bg-primary/30 text-primary px-1.5 py-0.5 rounded-full font-bold">
                      Active
                    </span>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VideoPlayer;
