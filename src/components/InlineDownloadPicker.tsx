import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Download, AlertTriangle, Lock, CheckCircle2 } from "lucide-react";
import { plexhd, type PlexHDStream } from "@/services/plexhd";
import { downloadsManager } from "@/hooks/use-downloads";
import { putBlob } from "@/services/offline-storage";
import { useAuth } from "@/contexts/AuthContext";
import { useDownloadPermission } from "@/hooks/use-download-permission";
import PremiumLockedDialog from "@/components/PremiumLockedDialog";
import AppRequiredDialog from "@/components/AppRequiredDialog";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { GENERIC_ERROR_MESSAGE, userErrorMessage } from "@/lib/user-error";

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
  /** Route identity retained for offline playback. */
  plexDetailPath?: string;
  plexSubjectId?: string;
  subtitle?: { text: string; language: string };
}

/**
 * Inline quality picker rendered directly on the detail page — no bottom
 * sheet. Streams are resolved automatically so the user just taps the
 * quality they want and the download starts.
 */
export const InlineDownloadPicker = ({
  tmdbId, title, posterUrl, year, season, episode, originalTitle, runtimeMinutes,
  plexDetailPath, plexSubjectId, subtitle,
}: Props) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { requestDownload, dialogOpen, closeDialog, appDialogOpen, closeAppDialog, role } = useDownloadPermission();
  const [streams, setStreams] = useState<PlexHDStream[]>([]);
  const [resolvedSubjectId, setResolvedSubjectId] = useState(plexSubjectId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [startedId, setStartedId] = useState<string | null>(null);
  const [preparingId, setPreparingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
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
  }, [user, title, year, season, episode, originalTitle, runtimeMinutes, plexDetailPath, plexSubjectId]);

  const handleDownload = (s: PlexHDStream) => {
    // Role gate: guest opens dialog, registered redirects, premium proceeds.
    requestDownload(() => {
      const safe = title.replace(/[^\w\s-]+/g, "").trim().replace(/\s+/g, "_") || "video";
      const epSeg = typeof season === "number" && typeof episode === "number" && (season || episode)
        ? `_S${season}E${episode}` : "";
      const filename = `${safe}${epSeg}_${s.quality}p.mp4`;
      const id = `${safe}${epSeg}_${s.quality}`;
      setPreparingId(id);
      void (async () => {
        const subtitleBlobId = subtitle?.text ? `${id}:subtitle` : undefined;
        if (subtitleBlobId && subtitle) {
          await putBlob(subtitleBlobId, new Blob([subtitle.text], { type: "text/vtt" }));
        }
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
          subtitleBlobId,
          subtitleFilename: subtitleBlobId ? filename.replace(/\.mp4$/i, ".vtt") : undefined,
          subtitleLanguage: subtitleBlobId ? subtitle?.language : undefined,
        });
        setStartedId(id);
      })().catch(() => {
        setError("Could not save the selected subtitle with this download. Please try again.");
      }).finally(() => setPreparingId(null));
    });
  };


  if (!user) {
    return (
      <>
        <div className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
          <Lock className="h-5 w-5 text-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-foreground">Download requires Premium</p>
            <p className="text-xs text-muted-foreground">Sign in and subscribe to watch offline.</p>
          </div>
          <button
            onClick={() => requestDownload(() => { /* guests handled by dialog */ })}
            className="rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs px-3 py-2"
          >
            Download
          </button>
        </div>
        <PremiumLockedDialog open={dialogOpen} onClose={closeDialog} />
        <AppRequiredDialog open={appDialogOpen} onClose={closeAppDialog} />
      </>
    );
  }

  return (
    <div className="relative rounded-2xl overflow-hidden p-[1.5px] bg-gradient-to-r from-primary via-primary to-primary shadow-lg shadow-primary/20">
      <div className="rounded-[calc(1rem-1px)] bg-card p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary via-primary to-primary text-primary-foreground shadow-md shadow-primary/30">
              <Download className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-black tracking-tight text-foreground">
                Download &amp; watch offline
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                Choose your quality
              </p>
            </div>
          </div>
        </div>

        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-6 justify-center">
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
          <div className="grid grid-cols-3 gap-2.5">
            <AnimatePresence initial={false}>
              {streams.map((s, idx) => {
                const safe = title.replace(/[^\w\s-]+/g, "").trim().replace(/\s+/g, "_") || "video";
                const epSeg = typeof season === "number" && typeof episode === "number" && (season || episode)
                  ? `_S${season}E${episode}` : "";
                const id = `${safe}${epSeg}_${s.quality}`;
                const started = startedId === id;
                const preparing = preparingId === id;
                const isTop = idx === 0;
                return (
                  <motion.button
                    key={s.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleDownload(s)}
                    disabled={started || preparing}
                    className={`relative flex flex-col items-center justify-center rounded-xl py-4 px-2 overflow-hidden transition-all ${
                      started
                        ? "bg-gradient-to-br from-primary via-primary to-primary text-primary-foreground shadow-lg shadow-primary/40"
                        : isTop
                          ? "bg-gradient-to-br from-primary/20 via-primary/10 to-primary/20 border border-primary/40 text-foreground hover:from-primary/30 hover:to-primary/30"
                          : "bg-secondary border border-border text-foreground hover:bg-secondary/80"
                    }`}
                  >
                    {isTop && !started && (
                      <span className="absolute top-1 right-1 text-[8px] font-black uppercase tracking-wider text-primary-foreground bg-gradient-to-r from-primary via-primary to-primary px-1.5 py-0.5 rounded">
                        Best
                      </span>
                    )}
                    <span className="font-black text-lg leading-none">{s.quality}p</span>
                    {s.sizeMB ? (
                      <span className={`text-[10px] font-bold mt-1 ${started ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                        {s.sizeMB} MB
                      </span>
                    ) : null}
                    {(started || preparing) && (
                      <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider">
                        {preparing ? "Preparing subtitle…" : <><CheckCircle2 className="h-3 w-3" /> Started</>}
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
            className="w-full mt-4 py-2.5 rounded-lg bg-gradient-to-r from-primary via-primary to-primary text-primary-foreground text-xs font-black uppercase tracking-widest shadow-md shadow-primary/30 hover:brightness-110 transition"
          >
            Go to Downloads →
          </button>
        )}
      </div>
      <PremiumLockedDialog open={dialogOpen} onClose={closeDialog} />
      <AppRequiredDialog open={appDialogOpen} onClose={closeAppDialog} />
    </div>
  );
};
