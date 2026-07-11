import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Download, AlertTriangle, Lock, CheckCircle2 } from "lucide-react";
import { plexhd, type PlexHDStream } from "@/services/plexhd";
import { downloadsManager } from "@/hooks/use-downloads";
import { useAuth } from "@/contexts/AuthContext";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

interface Props {
  tmdbId: number;
  title: string;
  posterUrl?: string;
  year?: string;
  season?: number;
  episode?: number;
  /** Extra matching signals from TMDB. */
  originalTitle?: string;
  runtimeMinutes?: number;
  /** When set, skip resolution and use this PlexHD detailPath directly. */
  plexDetailPath?: string;
}

/**
 * Inline quality picker rendered directly on the detail page — no bottom
 * sheet. Streams are resolved automatically so the user just taps the
 * quality they want and the download starts.
 */
export const InlineDownloadPicker = ({
  tmdbId, title, posterUrl, year, season, episode, originalTitle, runtimeMinutes, plexDetailPath,
}: Props) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [streams, setStreams] = useState<PlexHDStream[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [startedId, setStartedId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      setLoading(true); setError("");
      try {
        let dp = plexDetailPath;
        if (!dp) {
          const mediaType = typeof season === "number" && season > 0 ? "tv" : "movie";
          const resolved = await plexhd.resolveDetailPath(title, year, mediaType, { originalTitle, runtimeMinutes });
          if (!resolved) throw new Error("iBlix source currently unavailable. Try after some time.");
          dp = resolved.detailPath;
        }
        const src = await plexhd.vidSource(
          dp,
          typeof season === "number" ? season : 0,
          typeof episode === "number" ? episode : 0,
        );
        if (cancelled) return;
        const sorted = [...(src.stream ?? [])].sort((a, b) => b.quality - a.quality);
        setStreams(sorted);
        if (!sorted.length) setError("iBlix source currently unavailable. Try after some time.");
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "iBlix source currently unavailable. Try after some time.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user, title, year, season, episode, originalTitle, runtimeMinutes, plexDetailPath]);

  const handleDownload = (s: PlexHDStream) => {
    const safe = title.replace(/[^\w\s-]+/g, "").trim().replace(/\s+/g, "_") || "video";
    const epSeg = typeof season === "number" && typeof episode === "number" && (season || episode)
      ? `_S${season}E${episode}` : "";
    const filename = `${safe}${epSeg}_${s.quality}p.mp4`;
    const url = new URL(s.downloadUrl, window.location.origin);
    url.searchParams.set("filename", filename);
    const id = `${safe}${epSeg}_${s.quality}`;
    downloadsManager.enqueue({
      id,
      tmdbId,
      title: title + epSeg.replace("_", " "),
      posterUrl,
      type: typeof season === "number" && season > 0 ? "tv" : "movie",
      season, episode, quality: s.quality,
      filename,
      url: url.toString(),
      sizeMB: s.sizeMB,
      plexDetailPath,
    });
    setStartedId(id);
  };

  if (!user) {
    return (
      <div className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
        <Lock className="h-5 w-5 text-primary shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-foreground">Sign in to download</p>
          <p className="text-xs text-muted-foreground">Save titles to watch offline anywhere.</p>
        </div>
        <button
          onClick={() => navigate("/profile")}
          className="rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs px-3 py-2"
        >
          Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className="flex items-center gap-2 px-1 pb-2">
        <Download className="h-4 w-4 text-primary" />
        <p className="text-xs font-black uppercase tracking-wider text-muted-foreground">
          Download quality
        </p>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4 justify-center">
          <LoadingSpinner size="sm" variant="muted" /> Finding qualities…
        </div>
      )}

      {!loading && error && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground py-3 px-2">
          <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && streams.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          <AnimatePresence initial={false}>
            {streams.map((s) => {
              const safe = title.replace(/[^\w\s-]+/g, "").trim().replace(/\s+/g, "_") || "video";
              const epSeg = typeof season === "number" && typeof episode === "number" && (season || episode)
                ? `_S${season}E${episode}` : "";
              const id = `${safe}${epSeg}_${s.quality}`;
              const started = startedId === id;
              return (
                <motion.button
                  key={s.id}
                  layout
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleDownload(s)}
                  disabled={started}
                  className={`flex flex-col items-center justify-center rounded-lg border transition-colors py-3 ${
                    started
                      ? "bg-primary/15 border-primary/40 text-primary"
                      : "border-border bg-background hover:bg-secondary text-foreground"
                  }`}
                >
                  <span className="font-black text-base">{s.quality}p</span>
                  {s.sizeMB ? (
                    <span className="text-[10px] text-muted-foreground font-semibold mt-0.5">
                      {s.sizeMB} MB
                    </span>
                  ) : null}
                  {started && (
                    <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Started
                    </span>
                  )}
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {startedId && (
        <button
          onClick={() => navigate("/downloads")}
          className="w-full mt-3 text-xs font-bold text-primary hover:underline"
        >
          Go to Downloads →
        </button>
      )}
    </div>
  );
};
