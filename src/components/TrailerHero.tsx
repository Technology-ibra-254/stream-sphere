import { useEffect, useRef } from "react";

interface TrailerHeroProps {
  youtubeId?: string;
  fallback: string;
  title: string;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        container: HTMLElement,
        options: {
          videoId: string;
          playerVars: Record<string, number | string>;
          events: {
            onReady?: (event: { target: YTPlayer }) => void;
            onStateChange?: (event: { data: number }) => void;
          };
        }
      ) => YTPlayer;
      PlayerState?: { ENDED: number; PLAYING: number; PAUSED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayer {
  unMute: () => void;
  setVolume: (volume: number) => void;
  playVideo: () => void;
  destroy: () => void;
}

const TrailerHero = ({ youtubeId, fallback, title }: TrailerHeroProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);

  useEffect(() => {
    if (!youtubeId || !containerRef.current) return;

    const createPlayer = () => {
      if (!window.YT?.Player || !containerRef.current) return;
      playerRef.current = new window.YT.Player(containerRef.current, {
        videoId: youtubeId,
        playerVars: {
          autoplay: 1,
          mute: 0,
          controls: 0,
          modestbranding: 1,
          showinfo: 0,
          rel: 0,
          iv_load_policy: 3,
          disablekb: 1,
          fs: 0,
          playsinline: 1,
          loop: 1,
          playlist: youtubeId,
        },
        events: {
          onReady: (event) => {
            event.target.unMute();
            event.target.setVolume(100);
            event.target.playVideo();
          },
        },
      });
    };

    if (window.YT?.Player) {
      createPlayer();
    } else {
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        const firstScriptTag = document.getElementsByTagName("script")[0];
        firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
      }
      window.onYouTubeIframeAPIReady = createPlayer;
    }

    return () => {
      try {
        playerRef.current?.destroy?.();
      } catch {
        // ignore destroy errors on unmount
      }
      playerRef.current = null;
    };
  }, [youtubeId]);

  if (!youtubeId) {
    return (
      <div className="relative w-full aspect-[4/3] sm:aspect-video bg-background overflow-hidden">
        <img src={fallback} alt={title} className="absolute inset-0 h-full w-full object-cover" />
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-[4/3] sm:aspect-video bg-background overflow-hidden">
      <div className="absolute inset-0 scale-[1.6] origin-center pointer-events-none">
        <div ref={containerRef} className="absolute inset-0 h-full w-full" />
      </div>
      <div className="absolute top-3 left-3 z-10">
        <span className="px-2.5 py-1 rounded-md bg-background/70 backdrop-blur-md text-foreground text-[10px] font-extrabold tracking-[0.18em] uppercase border border-border">
          Trailer
        </span>
      </div>
    </div>
  );
};

export default TrailerHero;
