import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowUp, Plus, Check, Play, Download } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import MovieRow from "@/components/MovieRow";
import VideoPlayer from "@/components/VideoPlayer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTVDetails, useSeasonEpisodes, useSimilarTV } from "@/hooks/use-tmdb";
import { posterUrl, backdropUrl } from "@/lib/tmdb";
import { useWatchlist, useContinueWatching } from "@/hooks/use-watchlist";
import { DownloadSheet } from "@/components/DownloadSheet";
import AppPromoDialog from "@/components/AppPromoDialog";

const WatchTV = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const season = searchParams.get("s") || "1";
  const episode = searchParams.get("e") || "1";

  const { data: show, isLoading } = useTVDetails(id!);
  const episodes = useSeasonEpisodes(id!, season);
  const similar = useSimilarTV(id!);
  const { toggle, isInWatchlist } = useWatchlist();
  const { upsert } = useContinueWatching();

  const inList = show ? isInWatchlist(show.id, "tv") : false;
  const [showTop, setShowTop] = useState(false);
  const [showDownload, setShowDownload] = useState(false);
  const [downloadEp, setDownloadEp] = useState<{ season: number; episode: number; name?: string } | null>(null);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 300);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (show) {
      const ep = episodes.data?.episodes?.find((e) => e.episode_number === Number(episode));
      upsert({
        id: show.id, type: "tv", title: show.name || "",
        poster_path: show.poster_path, backdrop_path: show.backdrop_path,
        season: Number(season), episode: Number(episode), episodeName: ep?.name,
      });
    }
  }, [show, season, episode, episodes.data]);

  const playEpisode = (s: number, e: number) => {
    setSearchParams({ s: String(s), e: String(e) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Compute the next episode: next in season, or E1 of next season.
  const currentEpNum = Number(episode);
  const currentSeasonNum = Number(season);
  const epList = episodes.data?.episodes ?? [];
  const nextInSeason = epList.find((e) => e.episode_number === currentEpNum + 1);
  const nextSeasonMeta = show?.seasons
    ?.filter((s) => s.season_number > 0)
    .sort((a, b) => a.season_number - b.season_number)
    .find((s) => s.season_number === currentSeasonNum + 1);

  const nextEpisodeInfo = nextInSeason
    ? {
        season: currentSeasonNum,
        episode: nextInSeason.episode_number,
        name: nextInSeason.name,
        still: nextInSeason.still_path ? posterUrl(nextInSeason.still_path, "w300") : null,
        overview: nextInSeason.overview,
      }
    : nextSeasonMeta
    ? {
        season: nextSeasonMeta.season_number,
        episode: 1,
        name: `Season ${nextSeasonMeta.season_number} premiere`,
        still: nextSeasonMeta.poster_path ? posterUrl(nextSeasonMeta.poster_path, "w300") : null,
        overview: nextSeasonMeta.overview,
      }
    : null;

  const handlePlayNext = () => {
    if (nextInSeason) playEpisode(currentSeasonNum, nextInSeason.episode_number);
    else if (nextSeasonMeta) playEpisode(nextSeasonMeta.season_number, 1);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-16"><Skeleton className="w-full aspect-video" /></div>
      </div>
    );
  }

  if (!show) return null;

  const currentEp = episodes.data?.episodes?.find((e) => e.episode_number === Number(episode));

  const poster = posterUrl(show.poster_path);

  return (
    <div className="relative min-h-screen bg-background">
      <AppPromoDialog />

      <Navbar />
      <div className="pt-16">
        <VideoPlayer
          tmdbId={show.id}
          type="tv"
          title={show.name || ""}
          originalTitle={(show as { original_name?: string }).original_name}
          year={(show.first_air_date || "").slice(0, 4)}
          season={Number(season)}
          episode={Number(episode)}
          posterUrl={
            currentEp?.still_path
              ? posterUrl(currentEp.still_path, "w780")
              : show.backdrop_path
              ? backdropUrl(show.backdrop_path)
              : posterUrl(show.poster_path)
          }
          nextEpisode={nextEpisodeInfo}
          onPlayNext={handlePlayNext}
          seasons={(show.seasons || []).filter((s) => s.season_number > 0).map((s) => s.season_number)}
          onSelectSeason={(s) => playEpisode(s, 1)}
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-1">{show.name}</h1>
        <p className="text-sm text-muted-foreground mb-1">Season {season}, Episode {episode}{currentEp ? `: ${currentEp.name}` : ""}</p>
        <p className="text-sm text-muted-foreground leading-relaxed mb-5 max-w-3xl">{currentEp?.overview || show.overview}</p>

        <div className="flex flex-wrap gap-3 mb-8">
          <Button
            variant="outline"
            className="gap-2 border-transparent bg-white text-black hover:bg-white/90 font-extrabold"
            onClick={() => toggle({ id: show.id, type: "tv", title: show.name || "", poster_path: show.poster_path, backdrop_path: show.backdrop_path })}
          >
            {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {inList ? "In Watchlist" : "Watchlist"}
          </Button>
          <Button
            className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold"
            onClick={() => setShowDownload(true)}
          >
            <Download className="h-4 w-4" /> Download
          </Button>
        </div>

        {/* Season selector */}
        {show.seasons && show.seasons.length > 0 && (
          <div className="mb-6">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-3">
              {show.seasons.filter((s) => s.season_number > 0).map((s) => (
                <button
                  key={s.id}
                  onClick={() => playEpisode(s.season_number, 1)}
                  className={`flex-shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                    Number(season) === s.season_number ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Season {s.season_number}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Episode list */}
        <div className="space-y-3 mb-10">
          {episodes.isLoading
            ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)
            : episodes.data?.episodes?.map((ep) => {
                const isActive = ep.episode_number === Number(episode);
                return (
                  <div
                    key={ep.id}
                    onClick={() => playEpisode(Number(season), ep.episode_number)}
                    className={`flex gap-4 rounded-lg p-3 cursor-pointer transition-colors ${isActive ? "bg-primary/10 ring-1 ring-primary" : "bg-card hover:bg-accent"}`}
                  >
                    <div className="flex-shrink-0 w-32 sm:w-40 aspect-video rounded-md overflow-hidden bg-secondary relative">
                      {ep.still_path ? (
                        <img src={posterUrl(ep.still_path, "w300")} alt={ep.name} loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-muted-foreground"><Play className="h-6 w-6" /></div>
                      )}
                      {isActive && (
                        <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                          <Play className="h-6 w-6 text-primary fill-primary" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground mb-1">E{ep.episode_number}. {ep.name}</p>
                      <p className="text-xs text-muted-foreground line-clamp-2">{ep.overview}</p>
                      {ep.runtime && <p className="text-xs text-muted-foreground mt-1">{ep.runtime} min</p>}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDownloadEp({ season: Number(season), episode: ep.episode_number, name: ep.name });
                        setShowDownload(true);
                      }}
                      className="flex-shrink-0 self-center w-9 h-9 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground flex items-center justify-center transition-colors"
                      aria-label={`Download episode ${ep.episode_number}`}
                      title="Download episode"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
        </div>

        {similar.data?.results && similar.data.results.length > 0 && (
          <MovieRow title="Recommended" movies={similar.data.results} />
        )}
      </div>
      <DownloadSheet
        open={showDownload}
        onClose={() => { setShowDownload(false); setDownloadEp(null); }}
        tmdbId={show.id}
        title={
          downloadEp
            ? `${show.name} — S${downloadEp.season}E${downloadEp.episode}${downloadEp.name ? ` · ${downloadEp.name}` : ""}`
            : `${show.name} — S${season}E${episode}`
        }
        originalTitle={(show as { original_name?: string }).original_name}
        posterUrl={poster}
        year={(show.first_air_date || "").slice(0, 4)}
        season={downloadEp ? downloadEp.season : Number(season)}
        episode={downloadEp ? downloadEp.episode : Number(episode)}
      />
      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-20 right-4 z-40 w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg hover:bg-primary/90 transition-colors"
          aria-label="Back to top"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}
      <BottomNav />
    </div>
  );
};

export default WatchTV;
