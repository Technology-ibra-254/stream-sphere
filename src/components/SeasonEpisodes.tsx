import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Play, Download as DownloadIcon, Loader2, CheckCircle2, Crown } from "lucide-react";
import { plexhd } from "@/services/plexhd";
import type { PlexHDSeason } from "@/services/plexhd";
import { downloadsManager } from "@/hooks/use-downloads";
import { useDownloadPermission } from "@/hooks/use-download-permission";
import { PremiumLockedDialog } from "@/components/PremiumLockedDialog";
import { AppRequiredDialog } from "@/components/AppRequiredDialog";
import { getSeasonEpisodes, IMG_BASE, searchMulti, type Episode } from "@/lib/tmdb";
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
 * Season / episode browser rendered below the player. Seasons stay collapsed
 * until the user taps the drop-down. Every episode shows its synopsis and can
 * be downloaded on its own; Premium users can also queue a whole season.
 */
const SeasonEpisodes = ({
  detailPath, tmdbId, title, posterUrl, seasons,
  currentSeason, currentEpisode, onSelectEpisode,
}: Props) => {
  // Collapsed by default — nothing opens until the user taps the drop-down.
  const [open, setOpen] = useState<number | null>(null);
  const [bulkSeason, setBulkSeason] = useState<number | null>(null);
  const [bulkProgress, setBulkProgress] = useState({ done: 0, total: 0 });
  const [doneSeasons, setDoneSeasons] = useState<number[]>([]);
  const [epBusy, setEpBusy] = useState<string | null>(null);
  const [epDone, setEpDone] = useState<string[]>([]);
  const { requestDownload, dialogOpen, closeDialog, appDialogOpen, closeAppDialog, role, canDownload } =
    useDownloadPermission();

  const sorted = useMemo(
    () => [...seasons].filter((s) => s && s.maxEp > 0).sort((a, b) => a.se - b.se),
    [seasons],
  );

  // tmdbId is a local watchlist hash, so resolve the actual TV id by title first.
  const { data: tmdbEpisodes } = useQuery({
    queryKey: ["tmdb-season", tmdbId, title, open],
    enabled: open !== null,
    staleTime: 24 * 60 * 60 * 1000,
    retry: 0,
    queryFn: async () => {
      const search = await searchMulti(title);
      const tvResults = search.results.filter((result) => result.media_type === "tv");
      const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const tv = tvResults.find((result) => normalize(result.name || "") === normalize(title)) || tvResults[0];
      if (!tv) return {} as Record<number, Episode>;

      const res = await getSeasonEpisodes(String(tv.id), String(open));
      const map: Record<number, Episode> = {};
      (res.episodes || []).forEach((episode) => { map[episode.episode_number] = episode; });
      return map;
    },
  });

  const queueEpisode = async (se: number, ep: number) => {
    const key = `${se}-${ep}`;
    setEpBusy(key);
    try {
      const src = await plexhd.vidSource(detailPath, se, ep);
      const best = [...(src.stream ?? [])].sort((a, b) => b.quality - a.quality)[0];
      if (!best) throw new Error("no-source");
      const base = safeName(title);
      downloadsManager.enqueue({
        id: `${base}_S${se}E${ep}_${best.quality}`,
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
      setEpDone((p) => (p.includes(key) ? p : [...p, key]));
      toast.success(`S${se}E${ep} added to downloads.`);
    } catch (e) {
      toast.error(userErrorMessage(e));
    } finally {
      setEpBusy(null);
    }
  };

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
                  aria-expanded={expanded}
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
                      {canDownload ? <DownloadIcon className="h-3.5 w-3.5" /> : <Crown className="h-3.5 w-3.5" />}
                      Season
                    </>
                  )}
                </button>
              </div>

              {expanded && (
                <div className="space-y-2 border-t border-border/60 p-3">
                  {Array.from({ length: s.maxEp }).map((_, i) => {
                    const ep = i + 1;
                    const key = `${s.se}-${ep}`;
                    const isCurrent = s.se === currentSeason && ep === currentEpisode;
                    const meta = open === s.se ? tmdbEpisodes?.[ep] : undefined;
                    const still = meta?.still_path ? `${IMG_BASE}/w300${meta.still_path}` : posterUrl;
                    const summary = meta?.overview?.trim() || `${title} · Season ${s.se}, Episode ${ep}`;
                    return (
                      <div
                        key={ep}
                        className={`flex items-start gap-3 rounded-[3px] border p-2.5 transition ${
                          isCurrent
                            ? "border-primary/50 bg-primary/15"
                            : "border-transparent bg-background/60 hover:border-primary/40"
                        }`}
                      >
                        <button
                          onClick={() => onSelectEpisode(s.se, ep)}
                          className="relative flex aspect-video w-28 shrink-0 items-center justify-center overflow-hidden rounded-[3px] bg-background"
                          aria-label={`Play episode ${ep}`}
                        >
                          {still && (
                            <img src={still} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80" />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                          <Play className="relative z-10 h-5 w-5 fill-foreground text-foreground" />
                        </button>

                        <button
                          onClick={() => onSelectEpisode(s.se, ep)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span className="block truncate text-sm font-extrabold text-foreground">
                            {ep}. {meta?.name || `Episode ${ep}`}
                            {isCurrent && <span className="ml-1 text-[10px] text-primary">NOW PLAYING</span>}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                            {summary}
                          </span>
                        </button>

                        <button
                          onClick={() => requestDownload(() => { void queueEpisode(s.se, ep); })}
                          disabled={epBusy === key}
                          aria-label={`Download season ${s.se} episode ${ep}`}
                          className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-foreground disabled:opacity-60"
                        >
                          {epBusy === key ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : epDone.includes(key) ? (
                            <CheckCircle2 className="h-4 w-4 text-primary" />
                          ) : canDownload ? (
                            <DownloadIcon className="h-4 w-4" />
                          ) : (
                            <Crown className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!canDownload && (
        <p className="mt-3 text-xs font-semibold text-muted-foreground">
          Episode and season downloads are a Premium feature.
        </p>
      )}

      <PremiumLockedDialog open={dialogOpen} onClose={closeDialog} />
      <AppRequiredDialog open={appDialogOpen} onClose={closeAppDialog} />
    </section>
  );
};

export default SeasonEpisodes;
