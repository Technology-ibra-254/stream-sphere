import { useEffect, useRef, useState } from "react";
import { plexhd, PlexHDStream, PlexHDCaption, PlexHDSearchItem } from "@/services/plexhd";
import { TvFocusable } from "../components/Focusable";
import { ArrowLeft, Loader2 } from "lucide-react";

const SEEK_STEP = 10;
const CONTROLS_HIDE_MS = 4000;

export default function TvPlayer({
  item,
  onExit,
}: {
  item: PlexHDSearchItem;
  onExit: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [streams, setStreams] = useState<PlexHDStream[]>([]);
  const [captions, setCaptions] = useState<PlexHDCaption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(true);
  const hideTimer = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const load = async () => {
      try {
        const src = await plexhd.vidSource({
          subjectId: item.subjectId,
          season: item.type === 2 ? 1 : undefined,
          episode: item.type === 2 ? 1 : undefined,
        });
        if (cancelled) return;
        const sorted = (src.stream || []).slice().sort((a, b) => b.quality - a.quality);
        setStreams(sorted);
        setCaptions(src.caption || []);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [item.subjectId, item.type]);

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
    const onKey = (e: KeyboardEvent) => {
      const v = videoRef.current;
      if (!v) return;
      armHide();
      switch (e.key) {
        case "Enter":
        case " ":
        case "MediaPlayPause":
          e.preventDefault();
          if (v.paused) v.play();
          else v.pause();
          break;
        case "ArrowLeft":
          e.preventDefault();
          v.currentTime = Math.max(0, v.currentTime - SEEK_STEP);
          break;
        case "ArrowRight":
          e.preventDefault();
          v.currentTime = Math.min(v.duration || Infinity, v.currentTime + SEEK_STEP);
          break;
        case "Backspace":
        case "Escape":
        case "GoBack":
          e.preventDefault();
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
          </div>
        </div>
      )}
    </div>
  );
}
