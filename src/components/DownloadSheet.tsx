import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Download, X, AlertTriangle, Lock } from "lucide-react";
import { plexhd, type PlexHDStream } from "@/services/plexhd";
import { downloadsManager } from "@/hooks/use-downloads";
import { useAuth } from "@/contexts/AuthContext";
import { useDownloadPermission } from "@/hooks/use-download-permission";
import PremiumLockedDialog from "@/components/PremiumLockedDialog";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { GENERIC_ERROR_MESSAGE, userErrorMessage } from "@/lib/user-error";

interface DownloadSheetProps {
  open: boolean;
  onClose: () => void;
  tmdbId: number;
  title: string;
  posterUrl?: string;
  /** For TV: pass season and episode so PlexHD resolves the right video. */
  year?: string;
  season?: number;
  episode?: number;
  /** Extra matching signals from TMDB. */
  originalTitle?: string;
  runtimeMinutes?: number;
  /** Optional: skip resolution by passing streams already fetched by the player. */
  streams?: PlexHDStream[];
  /** Existing route identity used to verify title resolution. */
  plexDetailPath?: string;
  /** PlexHD SubjectId used by the video-source API. */
  plexSubjectId?: string;
}

export const DownloadSheet = ({
  open, onClose, tmdbId, title, posterUrl, year, season, episode,
  originalTitle, runtimeMinutes, streams: streamsProp, plexDetailPath, plexSubjectId,
}: DownloadSheetProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { requestDownload, dialogOpen, closeDialog } = useDownloadPermission();
  const [streams, setStreams] = useState<PlexHDStream[]>(streamsProp ?? []);
  const [resolvedSubjectId, setResolvedSubjectId] = useState(plexSubjectId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!open || !user) return;
    setResolvedSubjectId(plexSubjectId);
    if (streamsProp?.length) { setStreams(streamsProp); return; }
    let cancelled = false;
    (async () => {
      setLoading(true); setError("");
      try {
        let subjectId = plexSubjectId;
        if (!subjectId) {
          const mediaType = typeof season === "number" && season > 0 ? "tv" : "movie";
          const resolved = await plexhd.resolveDetailPath(title, year, mediaType, { originalTitle, runtimeMinutes });
          if (!resolved || (plexDetailPath && resolved.detailPath !== plexDetailPath)) {
            throw new Error(GENERIC_ERROR_MESSAGE);
          }
          subjectId = resolved.subjectId;
        }
        setResolvedSubjectId(subjectId);
        const src = await plexhd.vidSource(
          subjectId,
          typeof season === "number" ? season : 0,
          typeof episode === "number" ? episode : 0,
        );
        if (cancelled) return;
        const sorted = [...(src.stream ?? [])].sort((a, b) => b.quality - a.quality);
        setStreams(sorted);
        if (!sorted.length) setError(GENERIC_ERROR_MESSAGE);
      } catch (e) {
        if (!cancelled) setError(userErrorMessage(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [open, user, title, year, season, episode, originalTitle, runtimeMinutes, streamsProp, plexDetailPath, plexSubjectId]);

  const handleDownload = (s: PlexHDStream) => {
    // Gate by role: guest→dialog, registered→/premium, premium→proceed.
    requestDownload(() => {
      const safe = title.replace(/[^\w\s-]+/g, "").trim().replace(/\s+/g, "_") || "video";
      const epSeg = typeof season === "number" && typeof episode === "number" && (season || episode)
        ? `_S${season}E${episode}` : "";
      const filename = `${safe}${epSeg}_${s.quality}p.mp4`;
      const id = `${safe}${epSeg}_${s.quality}`;
      downloadsManager.enqueue({
        id,
        tmdbId,
        title: title + epSeg.replace("_", " "),
        posterUrl,
        type: typeof season === "number" && season > 0 ? "tv" : "movie",
        season, episode, quality: s.quality,
        filename,
        url: s.downloadUrl,
        sizeMB: s.sizeMB,
        plexDetailPath,
        plexSubjectId: resolvedSubjectId,
      });
      onClose();
      navigate("/downloads");
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-x-0 bottom-0 top-1/2 z-[80] bg-black/40"
          />
          <motion.div
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed inset-x-0 bottom-0 z-[81] max-h-[70vh] bg-card border-t border-border rounded-t-[3px] shadow-2xl flex flex-col safe-bottom"
          >
            <div className="flex justify-center pt-2 pb-1">
              <div className="w-12 h-1.5 rounded-full bg-muted-foreground/40" />
            </div>

            <div className="flex items-center justify-between px-5 pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <Download className="h-5 w-5 text-primary" />
                <h3 className="font-extrabold text-foreground">Download</h3>
              </div>
              <button
                onClick={onClose}
                aria-label="Close download sheet"
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-secondary text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <div className="flex gap-3 mb-5">
                {posterUrl && (
                  <img
                    src={posterUrl}
                    alt={title}
                    className="w-16 h-24 rounded-lg object-cover ring-1 ring-border shadow"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-muted-foreground font-bold">Choose quality</p>
                  <p className="font-extrabold text-foreground line-clamp-2">{title}</p>
                </div>
              </div>

              {!user && (
                <div className="flex flex-col items-center gap-3 text-center py-6">
                  <Lock className="h-8 w-8 text-primary" />
                  <p className="text-sm font-bold text-foreground">Download Available for Premium Members</p>
                  <p className="text-xs text-muted-foreground">Sign in and subscribe to Premium to download and watch offline.</p>
                  <button
                    onClick={() => { onClose(); requestDownload(() => {}); }}
                    className="mt-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm px-5 py-2"
                  >
                    Continue
                  </button>
                </div>
              )}

              {loading && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-6 justify-center">
                  <LoadingSpinner size="sm" variant="muted" /> Resolving download sources…
                </div>
              )}

              {!loading && error && (
                <div className="flex flex-col items-center gap-2 text-center py-6">
                  <AlertTriangle className="h-8 w-8 text-destructive" />
                  <p className="text-sm text-muted-foreground">{error}</p>
                </div>
              )}

              {!loading && !error && streams.length > 0 && (
                <div className="space-y-2">
                  {streams.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => handleDownload(s)}
                      className="w-full flex items-center justify-between gap-3 rounded-lg border border-border bg-background hover:bg-secondary transition-colors px-4 py-3 text-left"
                    >
                      <div className="flex items-center gap-3">
                        <Download className="h-4 w-4 text-primary" />
                        <span className="font-bold text-foreground">{s.quality}p</span>
                      </div>
                      {s.sizeMB ? (
                        <span className="text-xs text-muted-foreground font-semibold">{s.sizeMB} MB</span>
                      ) : null}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
      <PremiumLockedDialog open={dialogOpen} onClose={closeDialog} />
    </AnimatePresence>
  );
};
