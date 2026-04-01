import { useState, useEffect, useCallback, useRef } from "react";
import { AlertTriangle, RefreshCw, Server, Shield, ShieldCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

interface StreamProvider {
  name: string;
  getMovieUrl: (tmdbId: number) => string;
  getTVUrl: (tmdbId: number, season: number, episode: number) => string;
}

const PROVIDERS: StreamProvider[] = [
  {
    name: "Cinetaro",
    getMovieUrl: (id) => `https://api.cinetaro.buzz/embed/movie/${id}`,
    getTVUrl: (id, s, e) => `https://api.cinetaro.buzz/embed/tv/${id}/${s}/${e}`,
  },
  {
    name: "VidSrc",
    getMovieUrl: (id) => `https://vidsrc.xyz/embed/movie/${id}`,
    getTVUrl: (id, s, e) => `https://vidsrc.xyz/embed/tv/${id}/${s}/${e}`,
  },
  {
    name: "2Embed",
    getMovieUrl: (id) => `https://www.2embed.org/embed/movie/${id}`,
    getTVUrl: (id, s, e) => `https://www.2embed.org/embed/tv/${id}/${s}/${e}`,
  },
  {
    name: "VidSrc.to",
    getMovieUrl: (id) => `https://vidsrc.to/embed/movie/${id}`,
    getTVUrl: (id, s, e) => `https://vidsrc.to/embed/tv/${id}/${s}/${e}`,
  },
];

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
  const [showServerMenu, setShowServerMenu] = useState(false);
  const loadTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const provider = PROVIDERS[providerIndex];
  const embedUrl =
    type === "movie"
      ? provider.getMovieUrl(tmdbId)
      : provider.getTVUrl(tmdbId, season, episode);

  // Reset state when source changes
  useEffect(() => {
    setHasError(false);
    setIsLoading(true);
    setShieldActive(true);

    // Auto-fallback timeout: if iframe doesn't load in 15s, try next
    loadTimeoutRef.current = setTimeout(() => {
      if (isLoading) {
        handleFallback();
      }
    }, 15000);

    return () => {
      if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
    };
  }, [providerIndex, tmdbId, season, episode]);

  const handleIframeLoad = useCallback(() => {
    setIsLoading(false);
    if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
  }, []);

  const handleFallback = useCallback(() => {
    if (providerIndex < PROVIDERS.length - 1) {
      setProviderIndex((prev) => prev + 1);
    } else {
      setHasError(true);
      setIsLoading(false);
    }
  }, [providerIndex]);

  const handleRetry = () => {
    setProviderIndex(0);
    setHasError(false);
    setIsLoading(true);
    setShieldActive(true);
  };

  const switchProvider = (index: number) => {
    setProviderIndex(index);
    setShowServerMenu(false);
  };

  // Click shield: absorb first click (which usually triggers ad redirect)
  const handleShieldClick = () => {
    setShieldActive(false);
  };

  return (
    <div className="relative w-full aspect-video bg-black rounded-lg overflow-hidden group">
      {/* Loading spinner */}
      <AnimatePresence>
        {isLoading && !hasError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/80"
          >
            <Loader2 className="h-10 w-10 text-primary animate-spin" />
            <p className="text-sm text-muted-foreground">
              Loading from <span className="text-foreground font-medium">{provider.name}</span>…
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error state */}
      {hasError ? (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 text-muted-foreground bg-black">
          <AlertTriangle className="h-10 w-10 text-destructive" />
          <p className="text-sm font-medium">All streaming sources unavailable.</p>
          <Button variant="outline" size="sm" className="gap-2" onClick={handleRetry}>
            <RefreshCw className="h-4 w-4" /> Retry All
          </Button>
        </div>
      ) : (
        <>
          {/* Iframe with sandbox restrictions */}
          <iframe
            ref={iframeRef}
            key={`${providerIndex}-${tmdbId}-${season}-${episode}`}
            src={embedUrl}
            className="absolute inset-0 w-full h-full"
            allowFullScreen
            referrerPolicy="no-referrer"
            allow="autoplay; fullscreen; encrypted-media"
            sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
            onLoad={handleIframeLoad}
            onError={() => handleFallback()}
          />

          {/* Click shield overlay — absorbs the first tap */}
          <AnimatePresence>
            {shieldActive && !isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={handleShieldClick}
                className="absolute inset-0 z-10 cursor-pointer flex items-center justify-center"
              >
                <div className="flex flex-col items-center gap-2 pointer-events-none">
                  <div className="bg-black/60 backdrop-blur-sm rounded-full p-4">
                    <Shield className="h-8 w-8 text-primary" />
                  </div>
                  <span className="text-xs text-white/80 bg-black/50 px-3 py-1 rounded-full">
                    Tap to play
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}

      {/* Controls overlay — visible on hover/tap */}
      <div className="absolute top-2 right-2 z-30 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        {/* Shield status */}
        <div className="bg-black/70 backdrop-blur-sm rounded-full px-2 py-1 flex items-center gap-1">
          {shieldActive ? (
            <Shield className="h-3.5 w-3.5 text-primary" />
          ) : (
            <ShieldCheck className="h-3.5 w-3.5 text-green-400" />
          )}
          <span className="text-[10px] text-white/80">
            {shieldActive ? "Protected" : "Active"}
          </span>
        </div>

        {/* Server switch button */}
        <button
          onClick={() => setShowServerMenu(!showServerMenu)}
          className="bg-black/70 backdrop-blur-sm rounded-full px-2 py-1 flex items-center gap-1 hover:bg-black/90 transition-colors"
        >
          <Server className="h-3.5 w-3.5 text-white/80" />
          <span className="text-[10px] text-white/80">{provider.name}</span>
        </button>
      </div>

      {/* Server menu dropdown */}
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
              {PROVIDERS.map((p, i) => (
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
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VideoPlayer;
