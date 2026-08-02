import { useEffect, useRef, useState } from "react";
import { plexhd, PlexHDStream, PlexHDCaption, PlexHDSearchItem } from "@/services/plexhd";
import { TvFocusable } from "../components/Focusable";
import { ArrowLeft, Loader2 } from "lucide-react";
import { detailPathToId } from "@/hooks/use-plexhd";
import {
  getSavedProgress,
  saveProgressToStore,
  useContinueWatching,
} from "@/hooks/use-watchlist";

const SEEK_STEP = 10;
const CONTROLS_HIDE_MS = 4000;

export default function TvPlayer({
  item,
  onExit,
  season,
  episode,
}: {
  item: PlexHDSearchItem;
  onExit: () => void;
  season?: number;
  episode?: number;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [streams, setStreams] = useState<PlexHDStream[]>([]);
  const [captions, setCaptions] = useState<PlexHDCaption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(true);
  const hideTimer = useRef<number | null>(null);
  const { upsert } = useContinueWatching();

  const isSeries = item.type === 2;
  const s = isSeries ? season || 1 : 0;
  const e = isSeries ? episode || 1 : 0;
  const mediaType: "movie" | "tv" = isSeries ? "tv" : "movie";
  const mediaId = detailPathToId(item.detailPath);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const load = async () => {
      try {
        const src = await plexhd.vidSource(item.detailPath, s, e);
        if (cancelled) return;
        const sorted = (src.stream || []).slice().sort((a, b) => b.quality - a.quality);
        setStreams(sorted);
        setCaptions(src.caption || []);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [item.detailPath, s, e]);

  // Register in Continue Watching as soon as playback starts.
  useEffect(() => {
    upsert({
      id: mediaId,
      type: mediaType,
      title: item.title,
      poster_path: item.imageUrl ?? null,
      backdrop_path: item.imageUrl ?? null,
      season: s,
      episode: e,
      plexDetailPath: item.detailPath,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.detailPath, s, e]);

  const armHide = () => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    setShowControls(true);
    hideTimer.current = window.setTimeout(() => setShowControls(false), CONTROLS_HIDE_MS);
  };

  useEffect(() => {
    armHide();
    return () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, []);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const v = videoRef.current;
      if (!v) return;
      armHide();
      switch (ev.key) {
        case "Enter":
        case " ":
        case "MediaPlayPause":
          ev.preventDefault();
          if (v.paused) v.play();
          else v.pause();
          break;
        case "ArrowLeft":
          ev.preventDefault();
          v.currentTime = Math.max(0, v.currentTime - SEEK_STEP);
          break;
        case "ArrowRight":
          ev.preventDefault();
          v.currentTime = Math.min(v.duration || Infinity, v.currentTime + SEEK_STEP);
          break;
        case "Backspace":
        case "Escape":
        case "GoBack":
          ev.preventDefault();
          onExit();
          break;
      }
    };
    const onPlayPauseEvent = () => {
      const v = videoRef.current;
      if (!v) return;
      if (v.paused) v.play();
      else v.pause();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("iblix-tv-play-pause", onPlayPauseEvent);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("iblix-tv-play-pause", onPlayPauseEvent);
    };
  }, [onExit]);

  const first = streams[0];

  return (
    <div className="tv-player-wrap" onMouseMove={armHide}>
      {loading && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", flexDirection: "column", gap: 16 }}>
          <Loader2 className="animate-spin" size={48} />
          <div style={{ fontSize: 20, fontWeight: 700 }}>Loading {item.title}…</div>
        </div>
      )}
      {error && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
          <div>{error}</div>
        </div>
      )}
      {first && (
        <video
          ref={videoRef}
          src={first.url}
          autoPlay
          controls={false}
          onLoadedMetadata={(ev) => {
            const saved = getSavedProgress(mediaId, mediaType, s, e);
            if (saved?.time && saved.time > 5) {
              ev.currentTarget.currentTime = saved.time;
            }
          }}
          onTimeUpdate={(ev) => {
            const v = ev.currentTarget;
            if (!v.duration || Math.floor(v.currentTime) % 5 !== 0) return;
            saveProgressToStore(mediaId, mediaType, s, e, v.currentTime, v.duration);
          }}
          style={{ width: "100%", height: "100%", background: "#000" }}
        >
          {captions.slice(0, 6).map((c) => (
            <track key={c.id} kind="subtitles" src={c.url} srcLang={c.lan} label={c.lanName} />
          ))}
        </video>
      )}
      {showControls && (
        <div style={{ position: "absolute", top: 24, left: 24, display: "flex", gap: 12, zIndex: 10 }}>
          <TvFocusable
            autoFocus
            onClick={onExit}
            className="tv-btn tv-btn-secondary"
            style={{ padding: "12px 20px", fontSize: 16 }}
          >
            <ArrowLeft size={20} /> Back
          </TvFocusable>
          <div className="tv-btn tv-btn-secondary" style={{ padding: "12px 20px", fontSize: 16, pointerEvents: "none" }}>
            {item.title}
            {isSeries ? ` · S${s} E${e}` : ""}
          </div>
        </div>
      )}
    </div>
  );
}
