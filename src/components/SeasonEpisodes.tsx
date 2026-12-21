import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Play, Download as DownloadIcon, Loader2, CheckCircle2, Crown } from "lucide-react";
import { plexhd } from "@/services/plexhd";
import type { PlexHDSeason } from "@/services/plexhd";
import { downloadsManager } from "@/hooks/use-downloads";
import { useDownloadPermission } from "@/hooks/use-download-permission";
import { PremiumLockedDialog } from "@/components/PremiumLockedDialog";
import { AppRequiredDialog } from "@/components/AppRequiredDialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getSeasonEpisodes, IMG_BASE, searchMulti, type Episode } from "@/lib/tmdb";
import { userErrorMessage } from "@/lib/user-error";
import { toast } from "sonner";

interface Props {
  detailPath: string;
  subjectId: string;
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
 * Season picker and episode list rendered below the player. Episodes show
 * their synopsis and can be downloaded individually or as a whole season.
 */
const SeasonEpisodes = ({
  detailPath, subjectId, tmdbId, title, posterUrl, seasons,
  currentSeason, currentEpisode, onSelectEpisode,
}: Props) => {
  const [selectedSeason, setSelectedSeason] = useState(currentSeason);
  const [episodesOpen, setEpisodesOpen] = useState(false);
  const [seasonMenuOpen, setSeasonMenuOpen] = useState(false);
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
  const activeSeason =
    sorted.find((season) => season.se === selectedSeason) ??
    sorted.find((season) => season.se === currentSeason) ??
    sorted[0];
  const activeSeasonNumber = activeSeason?.se ?? null;

  useEffect(() => {
    setSelectedSeason(currentSeason);
  }, [currentSeason]);

  const selectEpisode = (season: number, episode: number) => {
    setEpisodesOpen(false);
    setSeasonMenuOpen(false);
    onSelectEpisode(season, episode);
  };

  // tmdbId is a local watchlist hash, so resolve the actual TV id by title first.
  const { data: tmdbEpisodes } = useQuery({
    queryKey: ["tmdb-season", tmdbId, title, activeSeasonNumber],
    enabled: activeSeasonNumber !== null,
    staleTime: 24 * 60 * 60 * 1000,
    retry: 0,
    queryFn: async () => {
      const search = await searchMulti(title);
      const tvResults = search.results.filter((result) => result.media_type === "tv");
      const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const tv = tvResults.find((result) => normalize(result.name || "") === normalize(title)) || tvResults[0];
      if (!tv) return {} as Record<number, Episode>;

      const res = await getSeasonEpisodes(String(tv.id), String(activeSeasonNumber));
      const map: Record<number, Episode> = {};
      (res.episodes || []).forEach((episode) => { map[episode.episode_number] = episode; });
      return map;
    },
  });

  const queueEpisode = async (se: number, ep: number) => {
    const key = `${se}-${ep}`;
    setEpBusy(key);
    try {
      const src = await plexhd.vidSource(subjectId, se, ep);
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
        plexSubjectId: subjectId,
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
          const src = await plexhd.vidSource(subjectId, se, ep);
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
              plexSubjectId: subjectId,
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

  if (!activeSeason) return null;

  return (
    <section className="keep-dark mb-10 text-white">
      <button
        type="button"
        onClick={() => setEpisodesOpen(true)}
        aria-haspopup="dialog"
        className="flex min-h-[54px] w-full items-center justify-between gap-3 border-y border-white/15 py-3 text-left text-white"
      >
        <span>
          <span className="block text-xs font-bold uppercase tracking-widest text-zinc-400">Episodes</span>
          <span className="mt-1 block text-base font-bold">Season {activeSeason.se} · {activeSeason.maxEp} episodes</span>
        </span>
        <ChevronDown className="h-5 w-5 shrink-0 text-zinc-300" />
      </button>

      <Dialog
        open={episodesOpen}
        onOpenChange={(open) => {
          setEpisodesOpen(open);
          if (!open) setSeasonMenuOpen(false);
        }}
      >
        <DialogContent className="!fixed !left-0 !top-0 !z-[100] !flex !h-[100dvh] !max-h-[100dvh] !w-screen !max-w-none !translate-x-0 !translate-y-0 !flex-col !gap-0 !overflow-hidden !rounded-none !border-0 !bg-[#141414] !p-0 !text-white">
          <DialogHeader className="shrink-0 border-b border-white/10 bg-[#141414] px-4 pb-4 pt-5 text-left sm:px-6">
            <DialogTitle className="pr-10 text-xl font-black text-white">{title} · Episodes</DialogTitle>
            <DialogDescription className="sr-only">
              Choose a season and episode to play or download.
            </DialogDescription>
          </DialogHeader>

          <div className="relative flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#141414] px-4 py-4 sm:px-6">
            <button
              type="button"
              onClick={() => setSeasonMenuOpen((isOpen) => !isOpen)}
              aria-expanded={seasonMenuOpen}
              aria-haspopup="listbox"
              className="flex min-h-10 items-center gap-2 rounded-[4px] bg-[#2a2a2a] px-4 text-left text-sm font-bold text-white hover:bg-[#383838]"
            >
              <span>Season {activeSeason.se} ({activeSeason.maxEp} EP)</span>
              <ChevronDown className={`h-4 w-4 text-zinc-400 transition-transform ${seasonMenuOpen ? "rotate-180" : ""}`} />
            </button>

            {bulkSeason === activeSeason.se ? (
              <span role="status" className="text-sm font-semibold text-zinc-300">
                <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                {bulkProgress.done}/{bulkProgress.total}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => downloadSeason(activeSeason.se, activeSeason.maxEp)}
                disabled={bulkSeason !== null}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/10 disabled:opacity-50"
                aria-label={`Download season ${activeSeason.se}`}
                title={`Download season ${activeSeason.se}`}
              >
                {doneSeasons.includes(activeSeason.se) ? (
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                ) : canDownload ? (
                  <DownloadIcon className="h-5 w-5" />
                ) : (
                  <Crown className="h-5 w-5" />
                )}
              </button>
            )}

            {seasonMenuOpen && (
              <div
                role="listbox"
                aria-label="Select season"
                className="absolute left-4 top-full z-[101] mt-2 max-h-64 min-w-64 overflow-y-auto rounded-[4px] border border-white/15 bg-[#181818] p-1 shadow-xl sm:left-6"
              >
                {sorted.map((season) => (
                  <button
                    key={season.se}
                    type="button"
                    role="option"
                    aria-selected={season.se === activeSeason.se}
                    onClick={() => {
                      setSelectedSeason(season.se);
                      setSeasonMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-5 rounded px-3 py-2.5 text-left text-sm font-semibold text-white hover:bg-white/10"
                  >
                    <span>Season {season.se}</span>
                    <span className="text-zinc-400">{season.maxEp} EP</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="min-h-0 flex-1 divide-y divide-white/15 overflow-y-auto overscroll-contain">
            {Array.from({ length: activeSeason.maxEp }).map((_, index) => {
              const episodeNumber = index + 1;
              const key = `${activeSeason.se}-${episodeNumber}`;
              const isCurrent = activeSeason.se === currentSeason && episodeNumber === currentEpisode;
              const meta = tmdbEpisodes?.[episodeNumber];
              const still = meta?.still_path ? `${IMG_BASE}/w300${meta.still_path}` : posterUrl;
              const summary = meta?.overview?.trim();
              const busy = epBusy === key;
              const done = epDone.includes(key);

              return (
                <article
                  key={episodeNumber}
                  className={`px-4 py-4 sm:px-6 ${isCurrent ? "border-l-2 border-primary bg-white/[0.05]" : ""}`}
                >
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => selectEpisode(activeSeason.se, episodeNumber)}
                      className="relative aspect-video w-[40%] max-w-[220px] min-w-[116px] shrink-0 overflow-hidden rounded-[4px] bg-[#242424]"
                      aria-label={`Play episode ${episodeNumber}`}
                    >
                      {still && (
                        <img src={still} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                      )}
                      <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/90 bg-black/55">
                          <Play className="ml-0.5 h-5 w-5 fill-white text-white" />
                        </span>
                      </span>
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-2">
                        <button
                          type="button"
                          onClick={() => selectEpisode(activeSeason.se, episodeNumber)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span className="block text-base font-bold text-white sm:text-lg">
                            {episodeNumber}. {meta?.name || `Episode ${episodeNumber}`}
                          </span>
                          {isCurrent && (
                            <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                              Now playing
                            </span>
                          )}
                          {meta?.runtime ? (
                            <span className="mt-1 block text-sm text-zinc-400">{meta.runtime}m</span>
                          ) : null}
                        </button>
                        <button
                          type="button"
                          onClick={() => requestDownload(() => { void queueEpisode(activeSeason.se, episodeNumber); })}
                          disabled={busy}
                          aria-label={`Download season ${activeSeason.se} episode ${episodeNumber}`}
                          title={`Download season ${activeSeason.se} episode ${episodeNumber}`}
                          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white disabled:opacity-60"
                        >
                          {busy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : done ? (
                            <CheckCircle2 className="h-4 w-4 text-primary" />
                          ) : canDownload ? (
                            <DownloadIcon className="h-4 w-4" />
                          ) : (
                            <Crown className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                  {summary && (
                    <p className="mt-2.5 text-sm leading-relaxed text-zinc-300 sm:text-base">
                      {summary}
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          {!canDownload && (
            <p className="shrink-0 border-t border-white/10 bg-[#181818] px-4 py-3 text-xs font-semibold text-zinc-400 sm:px-6">
              Episode and season downloads are a Premium feature.
            </p>
          )}
        </DialogContent>
      </Dialog>

      <PremiumLockedDialog open={dialogOpen} onClose={closeDialog} />
      <AppRequiredDialog open={appDialogOpen} onClose={closeAppDialog} />
    </section>
  );
};

export default SeasonEpisodes;
