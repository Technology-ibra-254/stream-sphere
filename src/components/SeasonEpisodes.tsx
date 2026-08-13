import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Play, Download as DownloadIcon, Loader2, CheckCircle2, Crown } from "lucide-react";
import { plexhd } from "@/services/plexhd";
import type { PlexHDSeason } from "@/services/plexhd";
import { downloadsManager } from "@/hooks/use-downloads";
import { useDownloadPermission } from "@/hooks/use-download-permission";
import { PremiumLockedDialog } from "@/components/PremiumLockedDialog";
import { AppRequiredDialog } from "@/components/AppRequiredDialog";
import { userErrorMessage } from "@/lib/user-error";
import { toast } from "sonner";

interface Props {
  detailPath: string;
  tmdbId: number;
  title: string;
  posterUrl?: string;
  seasons: PlexHDSeason[];
  currentSeason: number;
  currentEpisode: number;
  onSelectEpisode: (season: number, episode: number) => void;
}

const safeName = (title: string) =>
  title.replace(/[^\w\s-]+/g, "").trim().replace(/\s+/g, "_") || "video";

/**
 * Season / episode browser rendered below the player. Each season expands to
 * show its episodes, and Premium users can queue an entire season at once.
 */
const SeasonEpisodes = ({
  detailPath, tmdbId, title, posterUrl, seasons,
  currentSeason, currentEpisode, onSelectEpisode,
}: Props) => {
  const [open, setOpen] = useState<number | null>(currentSeason || seasons[0]?.se || null);
  const [bulkSeason, setBulkSeason] = useState<number | null>(null);
  const [bulkProgress, setBulkProgress] = useState({ done: 0, total: 0 });
  const [doneSeasons, setDoneSeasons] = useState<number[]>([]);
  const { requestDownload, dialogOpen, closeDialog, appDialogOpen, closeAppDialog, role } =
    useDownloadPermission();

  useEffect(() => { setOpen(currentSeason || seasons[0]?.se || null); }, [currentSeason, seasons]);

  const sorted = useMemo(
    () => [...seasons].filter((s) => s && s.maxEp > 0).sort((a, b) => a.se - b.se),
    [seasons],
  );

  const downloadSeason = (se: number, maxEp: number) => {
    requestDownload(async () => {
      if (bulkSeason !== null) return;
      setBulkSeason(se);
      setBulkProgress({ done: 0, total: maxEp });
      let queued = 0;
      for (let ep = 1; ep <= maxEp; ep++) {
        try {
          const src = await plexhd.vidSource(detailPath, se, ep);
          const best = [...(src.stream ?? [])].sort((a, b) => b.quality - a.quality)[0];
          if (best) {
            const base = safeName(title);
            const id = `${base}_S${se}E${ep}_${best.quality}`;
            downloadsManager.enqueue({
              id,
              tmdbId,
              title: `${title} S${se}E${ep}`,
              posterUrl,
              type: "tv",
              season: se,
              episode: ep,
              quality: best.quality,
              filename: `${base}_S${se}E${ep}_${best.quality}p.mp4`,
              url: best.downloadUrl,
              sizeMB: best.sizeMB,
              plexDetailPath: detailPath,
            });
            queued++;
          }
        } catch (e) {
          if (ep === 1) toast.error(userErrorMessage(e));
        }
        setBulkProgress({ done: ep, total: maxEp });
      }
      setBulkSeason(null);
      if (queued > 0) {
        setDoneSeasons((p) => (p.includes(se) ? p : [...p, se]));
        toast.success(`Season ${se} queued — ${queued} episode${queued > 1 ? "s" : ""} downloading.`);
      }
    });
  };

  if (!sorted.length) return null;

  return (
    <section className="mb-10">
      <h3 className="mb-4 text-lg sm:text-xl font-black tracking-tight text-foreground">
        Seasons &amp; Episodes
      </h3>

      <div className="space-y-2">
        {sorted.map((s) => {
          const expanded = open === s.se;
          const busy = bulkSeason === s.se;
          return (
            <div key={s.se} className="overflow-hidden rounded-[3px] border border-border/70 bg-secondary/40">
              <div className="flex items-center">
                <button
                  onClick={() => setOpen(expanded ? null : s.se)}
                  className="flex flex-1 items-center gap-3 px-4 py-3.5 text-left"
                >
                  <ChevronDown
                    className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`}
                  />
                  <span className="text-sm font-black text-foreground">Season {s.se}</span>
                  <span className="text-xs font-bold text-muted-foreground">
                    {s.maxEp} episode{s.maxEp > 1 ? "s" : ""}
                  </span>
                  {s.se === currentSeason && (
                    <span className="ml-auto text-[10px] font-black uppercase tracking-widest text-primary">
                      Playing
                    </span>
                  )}
                </button>

                <button
                  onClick={() => downloadSeason(s.se, s.maxEp)}
                  disabled={bulkSeason !== null}
                  className="mr-3 flex shrink-0 items-center gap-1.5 rounded-[3px] bg-primary px-3 py-2 text-[11px] font-black uppercase tracking-wider text-primary-foreground disabled:opacity-60"
                  aria-label={`Download season ${s.se}`}
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {bulkProgress.done}/{bulkProgress.total}
                    </>
                  ) : doneSeasons.includes(s.se) ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Queued
                    </>
                  ) : (
                    <>
                      {role === "premium" ? <DownloadIcon className="h-3.5 w-3.5" /> : <Crown className="h-3.5 w-3.5" />}
                      Season
                    </>
                  )}
                </button>
              </div>

              {expanded && (
                <div className="grid grid-cols-1 gap-2 border-t border-border/60 p-3 sm:grid-cols-2">
                  {Array.from({ length: s.maxEp }).map((_, i) => {
                    const ep = i + 1;
                    const isCurrent = s.se === currentSeason && ep === currentEpisode;
                    return (
                      <button
                        key={ep}
                        onClick={() => onSelectEpisode(s.se, ep)}
                        className={`group flex items-center gap-3 rounded-[3px] border p-2.5 text-left transition ${
                          isCurrent
                            ? "border-primary/50 bg-primary/15"
                            : "border-transparent bg-background/60 hover:border-primary/40 hover:bg-secondary"
                        }`}
                      >
                        <span className="relative flex aspect-video w-24 shrink-0 items-center justify-center overflow-hidden rounded-[3px] bg-background">
                          {posterUrl && (
                            <img src={posterUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-60" />
                          )}
                          <Play className="relative h-5 w-5 fill-foreground text-foreground" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-extrabold text-foreground">
                            Episode {ep}
                            {isCurrent && <span className="ml-1 text-[10px] text-primary">NOW PLAYING</span>}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {title} · Season {s.se}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {role !== "premium" && (
        <p className="mt-3 text-xs font-semibold text-muted-foreground">
          Bulk season downloads are a Premium feature.
        </p>
      )}

      <PremiumLockedDialog open={dialogOpen} onClose={closeDialog} />
      <AppRequiredDialog open={appDialogOpen} onClose={closeAppDialog} />
    </section>
  );
};

export default SeasonEpisodes;
