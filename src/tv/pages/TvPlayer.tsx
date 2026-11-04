import { useEffect, useMemo, useRef, useState } from "react";
import {
  plexhd,
  PlexHDStream,
  PlexHDCaption,
  PlexHDSearchItem,
  PlexHDDetails,
} from "@/services/plexhd";
import { TvFocusable } from "../components/Focusable";
import {
  ArrowLeft, Loader2, Play, Pause, RotateCcw, RotateCw, SkipForward,
  Subtitles, Settings2, Gauge,
} from "lucide-react";
import { detailPathToId } from "@/hooks/use-plexhd";
import {
  getSavedProgress,
  saveProgressToStore,
  useContinueWatching,
} from "@/hooks/use-watchlist";
import { GENERIC_ERROR_MESSAGE, userErrorMessage } from "@/lib/user-error";

const SEEK_STEP = 10;
const CONTROLS_HIDE_MS = 4000;
const INTRO_SKIP_SECONDS = 85;
const SPEEDS = [0.5, 1, 1.25, 1.5, 2];

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
    : `${m}:${String(sec).padStart(2, "0")}`;
};

export default function TvPlayer({
  item,
  onExit,
  canWatchTitle = true,
  onPreviewEnded,
  season,
  episode,
}: {
  item: PlexHDSearchItem;
  onExit: () => void;
  canWatchTitle?: boolean;
  onPreviewEnded?: () => void;
  season?: number;
  episode?: number;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [streams, setStreams] = useState<PlexHDStream[]>([]);
  const [captions, setCaptions] = useState<PlexHDCaption[]>([]);
  const [qualityIdx, setQualityIdx] = useState(0);
  const [captionIdx, setCaptionIdx] = useState(-1);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [paused, setPaused] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [details, setDetails] = useState<PlexHDDetails | null>(null);
  const [trailerUrl, setTrailerUrl] = useState<string | null>(null);
  const [playingTrailer, setPlayingTrailer] = useState(false);
  const hideTimer = useRef<number | null>(null);
  const { upsert } = useContinueWatching();

  const isSeries = item.type === 2;
  const [s, setS] = useState(isSeries ? season || 1 : 0);
  const [e, setE] = useState(isSeries ? episode || 1 : 0);
  const mediaType: "movie" | "tv" = isSeries ? "tv" : "movie";
  const mediaId = detailPathToId(item.detailPath);

  const maxEpisode = useMemo(() => {
    const seasons = details?.resource?.seasons ?? [];
    return seasons.find((x) => x.se === s)?.maxEp ?? 0;
  }, [details, s]);
  const hasNextEpisode = isSeries && maxEpisode > 0 && e < maxEpisode;

  /* ---------- Source loading ---------- */
  useEffect(() => {
    let cancelled = false;
    if (!canWatchTitle) {
      setStreams([]);
      setCaptions([]);
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }
    setLoading(true);
    (async () => {
      try {
        const src = await plexhd.vidSource(item.detailPath, s, e);
        if (cancelled) return;
        const sorted = (src.stream || []).slice().sort((a, b) => b.quality - a.quality);
        setStreams(sorted);
        setQualityIdx(0);
        setCaptions(src.caption || []);
      } catch (err) {
        if (!cancelled) {
          setToastMsg(userErrorMessage(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [item.detailPath, s, e, canWatchTitle]);

  /* ---------- Details (seasons + trailer) ---------- */
  useEffect(() => {
    let cancelled = false;
    plexhd
      .details(item.subjectId)
      .then((d) => {
        if (cancelled) return;
        setDetails(d);
        const url = d?.subject?.trailer?.videoAddress?.url;
        const saved = getSavedProgress(mediaId, mediaType, s, e);
        // Trailer plays first only when starting fresh.
        if (url && (!canWatchTitle || !(saved?.time && saved.time > 5))) {
          setTrailerUrl(url);
          setPlayingTrailer(true);
        } else if (!canWatchTitle) {
          onPreviewEnded?.();
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.subjectId, canWatchTitle, onPreviewEnded]);

  /* ---------- Continue Watching registration ---------- */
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

  useEffect(() => {
    if (!toastMsg) return;
    const id = window.setTimeout(() => setToastMsg(null), 4500);
    return () => window.clearTimeout(id);
  }, [toastMsg]);

  const armHide = () => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    setShowControls(true);
    hideTimer.current = window.setTimeout(() => setShowControls(false), CONTROLS_HIDE_MS);
  };

  useEffect(() => {
    armHide();
    // The player owns the D-Pad while mounted.
    document.body.dataset.tvDpad = "off";
    return () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      delete document.body.dataset.tvDpad;
    };
  }, []);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play();
    else v.pause();
  };

  const seekBy = (delta: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.min(
      v.duration || Infinity,
      Math.max(0, v.currentTime + delta),
    );
  };

  const goNextEpisode = () => {
    if (!hasNextEpisode) return;
    setE((prev) => prev + 1);
    setPlayingTrailer(false);
    setToastMsg(`Playing S${s} · E${e + 1}`);
  };

  /* ---------- Remote / keyboard ---------- */
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const focusInControls = (document.activeElement as HTMLElement | null)?.closest(
        ".tv-player-controls",
      );
      armHide();
      switch (ev.key) {
        case "Enter":
        case " ":
        case "MediaPlayPause":
          if (focusInControls) return; // let the focused button handle it
          ev.preventDefault();
          togglePlay();
          break;
        case "ArrowLeft":
          if (focusInControls) return;
          ev.preventDefault();
          seekBy(-SEEK_STEP);
          break;
        case "ArrowRight":
          if (focusInControls) return;
          ev.preventDefault();
          seekBy(SEEK_STEP);
          break;
        case "ArrowDown": {
          ev.preventDefault();
          const first = document.querySelector<HTMLElement>(".tv-player-controls .tv-focusable");
          first?.focus();
          break;
        }
        case "ArrowUp":
          ev.preventDefault();
          (document.activeElement as HTMLElement | null)?.blur();
          break;
        case "Backspace":
        case "Escape":
        case "GoBack":
          ev.preventDefault();
          onExit();
          break;
      }
    };
    const onPlayPauseEvent = () => togglePlay();
    window.addEventListener("keydown", onKey);
    window.addEventListener("iblix-tv-play-pause", onPlayPauseEvent);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("iblix-tv-play-pause", onPlayPauseEvent);
    };
  }, [onExit, hasNextEpisode]);

  const current = streams[qualityIdx];
  const src = playingTrailer && trailerUrl ? trailerUrl : current?.url;
  const pct = duration ? Math.min(100, (time / duration) * 100) : 0;

  return (
    <div className="tv-player-wrap" onMouseMove={armHide}>
      {src && (
        <video
          key={src}
          ref={videoRef}
          src={src}
          autoPlay
          playsInline
          controls={false}
          onPlay={() => setPaused(false)}
          onPause={() => setPaused(true)}
          onWaiting={() => setLoading(true)}
          onPlaying={() => setLoading(false)}
          onLoadedMetadata={(ev) => {
            setDuration(ev.currentTarget.duration || 0);
            ev.currentTarget.playbackRate = SPEEDS[speedIdx];
            if (playingTrailer) return;
            const saved = getSavedProgress(mediaId, mediaType, s, e);
            if (saved?.time && saved.time > 5) ev.currentTarget.currentTime = saved.time;
          }}
          onTimeUpdate={(ev) => {
            const v = ev.currentTarget;
            setTime(v.currentTime);
            if (playingTrailer) return;
            if (!v.duration || Math.floor(v.currentTime) % 5 !== 0) return;
            saveProgressToStore(mediaId, mediaType, s, e, v.currentTime, v.duration);
          }}
          onEnded={() => {
            if (playingTrailer) {
              setPlayingTrailer(false);
              if (!canWatchTitle) onPreviewEnded?.();
              return;
            }
            if (hasNextEpisode) goNextEpisode();
            else onExit();
          }}
          onError={() => {
            if (playingTrailer) {
              setPlayingTrailer(false);
              if (!canWatchTitle) onPreviewEnded?.();
              return;
            }
            // Step down a quality level automatically before giving up.
            if (qualityIdx < streams.length - 1) {
              setQualityIdx((i) => i + 1);
              setToastMsg("Switching to a more stable quality…");
            } else {
              setToastMsg(GENERIC_ERROR_MESSAGE);
            }
          }}
          style={{ width: "100%", height: "100%", background: "#000" }}
        >
          {captionIdx >= 0 && captions[captionIdx] && (
            <track
              default
              kind="subtitles"
              src={captions[captionIdx].url}
              srcLang={captions[captionIdx].lan}
              label={captions[captionIdx].lanName}
            />
          )}
        </video>
      )}

      {loading && (
        <div className="tv-player-spinner">
          <Loader2 className="animate-spin" size={54} />
        </div>
      )}

      {toastMsg && <div className="tv-player-toast">{toastMsg}</div>}

      {playingTrailer && canWatchTitle && (
        <div className="tv-trailer-bar">
          <span className="tv-trailer-tag">Playing trailer</span>
          <TvFocusable
            autoFocus
            className="tv-btn tv-btn-primary"
            style={{ padding: "12px 22px", fontSize: 17 }}
            onClick={() => setPlayingTrailer(false)}
          >
            <SkipForward size={20} /> Skip Trailer
          </TvFocusable>
        </div>
      )}

      {/* Back arrow is always visible so the user can leave playback at any time. */}
      <div className="tv-player-top" style={{ opacity: showControls ? 1 : 0.75 }}>
        <TvFocusable
          className="tv-icon-btn plain"
          onClick={onExit}
          aria-label="Back to home"
        >
          <ArrowLeft size={26} />
        </TvFocusable>
        {showControls && canWatchTitle && (
          <div className="tv-player-title">
            {item.title}
            {isSeries ? ` · S${s} E${e}` : ""}
          </div>
        )}
      </div>

      {showControls && (
        <>


          <div className="tv-player-controls">
            <div className="tv-progress">
              <div className="tv-progress-fill" style={{ width: `${pct}%` }}>
                <span className="tv-progress-knob" />
              </div>
            </div>

            <div className="tv-progress-times">
              <span>{fmt(time)}</span>
              <span>-{fmt(Math.max(0, duration - time))}</span>
            </div>

            <div className="tv-player-buttons">
              <TvFocusable className="tv-pbtn" onClick={togglePlay} aria-label="Play or pause">
                {paused ? <Play size={22} fill="currentColor" /> : <Pause size={22} />}
              </TvFocusable>
              <TvFocusable className="tv-pbtn" onClick={() => seekBy(-SEEK_STEP)} aria-label="Rewind">
                <RotateCcw size={20} />
              </TvFocusable>
              <TvFocusable className="tv-pbtn" onClick={() => seekBy(SEEK_STEP)} aria-label="Forward">
                <RotateCw size={20} />
              </TvFocusable>
              <TvFocusable
                className="tv-pbtn wide"
                onClick={() => seekBy(INTRO_SKIP_SECONDS)}
              >
                Skip Intro
              </TvFocusable>
              {hasNextEpisode && (
                <TvFocusable className="tv-pbtn wide" onClick={goNextEpisode}>
                  <SkipForward size={18} /> Next Episode
                </TvFocusable>
              )}
              <TvFocusable
                className="tv-pbtn wide"
                onClick={() => {
                  const next = (speedIdx + 1) % SPEEDS.length;
                  setSpeedIdx(next);
                  if (videoRef.current) videoRef.current.playbackRate = SPEEDS[next];
                }}
              >
                <Gauge size={18} /> {SPEEDS[speedIdx]}x
              </TvFocusable>
              {captions.length > 0 && (
                <TvFocusable
                  className="tv-pbtn wide"
                  onClick={() =>
                    setCaptionIdx((i) => (i + 1 >= Math.min(captions.length, 6) ? -1 : i + 1))
                  }
                >
                  <Subtitles size={18} />{" "}
                  {captionIdx >= 0 ? captions[captionIdx].lanName : "Subtitles Off"}
                </TvFocusable>
              )}
              {streams.length > 1 && (
                <TvFocusable
                  className="tv-pbtn wide"
                  onClick={() => {
                    const v = videoRef.current;
                    const at = v?.currentTime ?? 0;
                    const next = (qualityIdx + 1) % streams.length;
                    setQualityIdx(next);
                    window.setTimeout(() => {
                      if (videoRef.current) videoRef.current.currentTime = at;
                    }, 400);
                  }}
                >
                  <Settings2 size={18} /> {streams[qualityIdx]?.quality}p
                </TvFocusable>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
