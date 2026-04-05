import { useState, useEffect, useCallback, useRef } from "react";
import { AlertTriangle, RefreshCw, Server, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

interface StreamProvider {
  name: string;
  displayName: string;
  getMovieUrl: (tmdbId: number) => string;
  getTVUrl: (tmdbId: number, season: number, episode: number) => string;
  disabled?: boolean;
}

const STREAM_PROVIDERS: StreamProvider[] = [
  {
    name: "VidLink",
    displayName: "iBlix1",
    getMovieUrl: (id) => `https://vidlink.pro/movie/${id}`,
    getTVUrl: (id, s, e) => `https://vidlink.pro/tv/${id}/${s}/${e}`,
  },
  {
    name: "VidPlus",
    displayName: "iBlix2",
    getMovieUrl: (id) => `https://player.vidplus.to/embed/movie/${id}`,
    getTVUrl: (id, s, e) => `https://player.vidplus.to/embed/tv/${id}/${s}/${e}`,
  },
  {
    name: "VidSrc.to",
    displayName: "iBlix3",
    getMovieUrl: (id) => `https://vidsrc.to/embed/movie/${id}`,
    getTVUrl: (id, s, e) => `https://vidsrc.to/embed/tv/${id}/${s}/${e}`,
  },
];

const ACTIVE_PROVIDERS = STREAM_PROVIDERS.filter((p) => !p.disabled);
const FALLBACK_TIMEOUT_MS = 10000;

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

  const handleFallback = useCallback(() => {
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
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
  }, []);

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

      {/* Server switch button */}
      <div className="absolute right-2 top-2 z-30 flex gap-2 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
        <button
          type="button"
          onClick={() => setShowServerMenu(!showServerMenu)}
          className="flex items-center gap-1 rounded-lg bg-background px-2.5 py-1.5 text-foreground border border-border transition-colors hover:bg-secondary"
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
            className="absolute top-12 right-2 z-30 bg-card border border-border rounded-lg shadow-xl overflow-hidden min-w-[160px]"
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
