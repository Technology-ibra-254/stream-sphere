import { useState, useEffect, useCallback, useRef } from "react";
import { AlertTriangle, RefreshCw, Server, Shield, ShieldCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

interface StreamProvider {
  name: string;
  getMovieUrl: (tmdbId: number) => string;
  getTVUrl: (tmdbId: number, season: number, episode: number) => string;
  disabled?: boolean;
  disabledReason?: string;
}

const STREAM_PROVIDERS: StreamProvider[] = [
  {
    name: "2Embed",
    getMovieUrl: (id) => `https://www.2embed.org/embed/movie/${id}`,
    getTVUrl: (id, s, e) => `https://www.2embed.org/embed/tv/${id}/${s}/${e}`,
  },
  {
    name: "VidSrc",
    getMovieUrl: (id) => `https://vsembed.ru/embed/movie/${id}`,
    getTVUrl: (id, s, e) => `https://vsembed.ru/embed/tv/${id}/${s}/${e}`,
  },
  {
    name: "VidSrc.to",
    getMovieUrl: (id) => `https://vidsrc.to/embed/movie/${id}`,
    getTVUrl: (id, s, e) => `https://vidsrc.to/embed/tv/${id}/${s}/${e}`,
  },
  {
    name: "Cinetaro",
    getMovieUrl: (id) => `https://api.cinetaro.buzz/embed/movie/${id}`,
    getTVUrl: (id, s, e) => `https://api.cinetaro.buzz/embed/tv/${id}/${s}/${e}`,
    disabled: true,
    disabledReason: "Temporarily unavailable",
  },
];

const ACTIVE_PROVIDERS = STREAM_PROVIDERS.filter((provider) => !provider.disabled);
const FALLBACK_TIMEOUT_MS = 10000;
const SHIELD_RELEASE_DELAY_MS = 900;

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
  const [shieldActive, setShieldActive] = useState(true);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [showServerMenu, setShowServerMenu] = useState(false);
  const loadTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const shieldTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const isLoadingRef = useRef(true);
  const providerIndexRef = useRef(0);

  const provider = ACTIVE_PROVIDERS[providerIndex] ?? ACTIVE_PROVIDERS[0];
  const embedUrl =
    type === "movie"
      ? provider.getMovieUrl(tmdbId)
      : provider.getTVUrl(tmdbId, season, episode);

  useEffect(() => {
    providerIndexRef.current = providerIndex;
  }, [providerIndex]);

  useEffect(() => {
    providerIndexRef.current = 0;
    setProviderIndex(0);
  }, [tmdbId, type, season, episode]);

  // Reset state when source or server changes
  useEffect(() => {
    setHasError(false);
    setIsLoading(true);
    setShieldActive(true);
    setIsUnlocking(false);
    setShowServerMenu(false);
    isLoadingRef.current = true;

    if (shieldTimeoutRef.current) clearTimeout(shieldTimeoutRef.current);
    loadTimeoutRef.current = setTimeout(() => {
      if (isLoadingRef.current) {
        handleFallback();
      }
    }, FALLBACK_TIMEOUT_MS);

    return () => {
      if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
      if (shieldTimeoutRef.current) clearTimeout(shieldTimeoutRef.current);
    };
  }, [providerIndex, tmdbId, type, season, episode, handleFallback]);

  const handleIframeLoad = useCallback(() => {
    isLoadingRef.current = false;
    setIsLoading(false);
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
  }, []);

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

  const handleRetry = () => {
    providerIndexRef.current = 0;
    setProviderIndex(0);
    setHasError(false);
    setIsLoading(true);
    setShieldActive(true);
    setIsUnlocking(false);
    setShowServerMenu(false);
    isLoadingRef.current = true;
  };

  const switchProvider = (index: number) => {
    providerIndexRef.current = index;
    setProviderIndex(index);
    setShowServerMenu(false);
  };

  const handleShieldClick = () => {
    if (isUnlocking) return;

    setIsUnlocking(true);
    if (shieldTimeoutRef.current) clearTimeout(shieldTimeoutRef.current);

    shieldTimeoutRef.current = setTimeout(() => {
      setShieldActive(false);
      setIsUnlocking(false);
    }, SHIELD_RELEASE_DELAY_MS);
  };

  return (
    <div className="group relative w-full aspect-video overflow-hidden rounded-lg border border-border bg-background">
      <AnimatePresence>
        {isLoading && !hasError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-background/90"
          >
            <Loader2 className="h-10 w-10 text-primary animate-spin" />
            <p className="text-sm text-muted-foreground">
              Loading from <span className="font-medium text-foreground">{provider.name}</span>…
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {hasError ? (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-background px-4 text-center text-muted-foreground">
          <AlertTriangle className="h-10 w-10 text-destructive" />
          <p className="text-sm font-medium text-foreground">All streaming sources are unavailable right now.</p>
          <Button variant="outline" size="sm" className="gap-2" onClick={handleRetry}>
            <RefreshCw className="h-4 w-4" /> Retry All
          </Button>
        </div>
      ) : (
        <>
          <iframe
            key={`${type}-${tmdbId}-${season}-${episode}-${provider.name}`}
            src={embedUrl}
            title={`${type}-${tmdbId}-player`}
            className="absolute inset-0 h-full w-full bg-background"
            allowFullScreen
            referrerPolicy="no-referrer"
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            sandbox="allow-scripts allow-same-origin allow-presentation"
            onLoad={handleIframeLoad}
            onError={handleFallback}
          />

          <AnimatePresence>
            {shieldActive && !isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={handleShieldClick}
                className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center"
              >
                <div className="pointer-events-none flex flex-col items-center gap-2">
                  <div className="rounded-full bg-background/75 p-4 backdrop-blur-sm">
                    <Shield className="h-8 w-8 text-primary" />
                  </div>
                  <span className="rounded-full bg-background/75 px-3 py-1 text-xs text-foreground">
                    {isUnlocking ? "Shield clearing…" : "Tap once to unlock playback"}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}

      <div className="absolute right-2 top-2 z-30 flex gap-2 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
        <div className="flex items-center gap-1 rounded-full bg-background/80 px-2 py-1 backdrop-blur-sm">
          {shieldActive ? (
            <Shield className="h-3.5 w-3.5 text-primary" />
          ) : (
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          )}
          <span className="text-[10px] text-foreground">
            {shieldActive ? "Protected" : "Unlocked"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowServerMenu(!showServerMenu)}
          className="flex items-center gap-1 rounded-full bg-background/80 px-2 py-1 text-foreground backdrop-blur-sm transition-colors hover:bg-background"
        >
          <Server className="h-3.5 w-3.5" />
          <span className="text-[10px]">{provider.name}</span>
        </button>
      </div>

      <AnimatePresence>
        {showServerMenu && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-12 right-2 z-30 bg-card/95 backdrop-blur-md border border-border rounded-lg shadow-xl overflow-hidden min-w-[160px]"
          >
            <div className="p-1">
              <p className="text-[10px] text-muted-foreground px-2 py-1 uppercase tracking-wider font-semibold">
                Switch Server
              </p>
              {ACTIVE_PROVIDERS.map((p, i) => (
                <button
                  key={p.name}
                  onClick={() => switchProvider(i)}
                  className={`w-full text-left text-sm px-3 py-2 rounded-md transition-colors flex items-center gap-2 ${
                    i === providerIndex
                      ? "bg-primary/20 text-primary font-medium"
                      : "text-foreground hover:bg-accent"
                  }`}
                >
                  <Server className="h-3.5 w-3.5" />
                  {p.name}
                  {i === providerIndex && (
                    <span className="ml-auto text-[10px] bg-primary/30 text-primary px-1.5 py-0.5 rounded-full">
                      Active
                    </span>
                  )}
                </button>
              ))}
              {STREAM_PROVIDERS.filter((provider) => provider.disabled).map((p) => (
                <div key={p.name} className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground opacity-70">
                  <Server className="h-3.5 w-3.5" />
                  <span>{p.name}</span>
                  <span className="ml-auto text-[10px] uppercase tracking-wide">{p.disabledReason}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VideoPlayer;
