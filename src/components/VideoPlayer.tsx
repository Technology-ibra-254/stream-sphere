import { useState, useEffect, useCallback, useRef } from "react";
import { AlertTriangle, RefreshCw, Server, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

interface StreamProvider {
  name: string;
  displayName: string;
  getMovieUrl: (tmdbId: number) => string;
  getTVUrl: (tmdbId: number, season: number, episode: number) => string;
  /** Origins that, when posting a message to us, count as a "ready" signal. */
  readyOrigins?: string[];
  /** Optional payload predicate — used when origin alone is too broad. */
  isReadyMessage?: (data: unknown) => boolean;
  disabled?: boolean;
}

// Provider-specific ready detection: trust the embed when it announces itself
// via postMessage instead of guessing via timeouts.
//   - VidLink: posts { type: "PLAYER_EVENT", ... } from vidlink.pro
//   - VidSrc.cc: posts player events from vidsrc.cc
//   - AutoEmbed: posts player events from player.autoembed.cc
const STREAM_PROVIDERS: StreamProvider[] = [
  {
    name: "VidKing",
    displayName: "iBlix1",
    getMovieUrl: (id) => `https://www.vidking.net/embed/movie/${id}?autoPlay=true`,
    getTVUrl: (id, s, e) =>
      `https://www.vidking.net/embed/tv/${id}/${s}/${e}?autoPlay=true&nextEpisode=true&episodeSelector=true`,
    readyOrigins: ["https://www.vidking.net", "https://vidking.net"],
  },
  {
    name: "Vidsrc",
    displayName: "iBlix2",
    getMovieUrl: (id) => `https://vidsrc.xyz/embed/movie?tmdb=${id}`,
    getTVUrl: (id, s, e) => `https://vidsrc.xyz/embed/tv?tmdb=${id}&season=${s}&episode=${e}`,
    readyOrigins: ["https://vidsrc.xyz", "https://vidsrc.in", "https://vidsrc.net"],
  },
  {
    name: "VidsrcPro",
    displayName: "iBlix3",
    getMovieUrl: (id) => `https://vidsrc.pro/embed/movie/${id}`,
    getTVUrl: (id, s, e) => `https://vidsrc.pro/embed/tv/${id}/${s}/${e}`,
    readyOrigins: ["https://vidsrc.pro"],
  },
  {
    name: "UpCloud",
    displayName: "iBlix4",
    getMovieUrl: (id) => `https://vidsrc.cc/v2/embed/movie/${id}?autoPlay=true`,
    getTVUrl: (id, s, e) => `https://vidsrc.cc/v2/embed/tv/${id}/${s}/${e}?autoPlay=true`,
    readyOrigins: ["https://vidsrc.cc"],
  },
];

const ACTIVE_PROVIDERS = STREAM_PROVIDERS.filter((p) => !p.disabled);
// Initial-load fallback: switches only if neither onLoad nor a ready signal arrives.
const FALLBACK_TIMEOUT_MS = 14000;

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
    if (stallTimeoutRef.current) clearTimeout(stallTimeoutRef.current);
  }, []);

  // Provider-specific ready hook: when the active embed posts a message from
  // its expected origin (and matches its payload predicate, if any), we treat
  // it as confirmed alive and cancel any pending fallback timer. This stops
  // iBlix2/3 from being prematurely switched on slow networks where the
  // iframe `load` event races the player boot.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const p = ACTIVE_PROVIDERS[providerIndexRef.current];
      if (!p) return;
      const originOk = !p.readyOrigins || p.readyOrigins.includes(e.origin);
      if (!originOk) return;
      if (p.isReadyMessage && !p.isReadyMessage(e.data)) return;
      isLoadingRef.current = false;
      setIsLoading(false);
      setIframeReady(true);
      if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Post-load stall detection intentionally omitted — iBlix2/3 don't emit
  // reliable mid-playback signals, so a background watchdog produced false
  // positives. We rely on initial-load fallback + ready hooks above.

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
    providerIndexRef.current = index;
    setProviderIndex(index);
    setShowServerMenu(false);
  };
  // Auto-fullscreen + landscape lock once the iframe is ready.
  // Browsers require a user gesture: we attach to the first pointerdown on the
  // document after mount, then release the listener. Errors are swallowed —
  // desktop browsers and iOS Safari often refuse orientation.lock, that's fine.
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const goFullscreen = async () => {
      const el = containerRef.current;
      if (!el) return;
      try {
        const anyEl = el as any;
        if (!document.fullscreenElement) {
          if (el.requestFullscreen) await el.requestFullscreen();
          else if (anyEl.webkitRequestFullscreen) anyEl.webkitRequestFullscreen();
        }
        const orientation = (screen as any).orientation;
        if (orientation?.lock) await orientation.lock("landscape").catch(() => {});
      } catch {
        /* user denied or unsupported */
      }
    };
    const onFirstTap = () => {
      goFullscreen();
      window.removeEventListener("pointerdown", onFirstTap);
    };
    window.addEventListener("pointerdown", onFirstTap, { once: true });
    // Also try immediately — works in some Android WebViews where the route
    // transition click still counts as an active gesture.
    goFullscreen();
    return () => window.removeEventListener("pointerdown", onFirstTap);
  }, [tmdbId, type, season, episode]);


  return (
    <div ref={containerRef} className="group relative w-full aspect-video overflow-hidden border border-border bg-background">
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

      {/* Server switch button */}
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

      <AnimatePresence>
        {showServerMenu && (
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
