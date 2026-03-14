import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Check, AlertTriangle, Play } from "lucide-react";
import Navbar from "@/components/Navbar";
import MovieRow from "@/components/MovieRow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTVDetails, useSeasonEpisodes, useSimilarTV } from "@/hooks/use-tmdb";
import { posterUrl } from "@/lib/tmdb";
import { useWatchlist, useContinueWatching } from "@/hooks/use-watchlist";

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
  const [iframeError, setIframeError] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);

  const dismissOverlay = useCallback(() => {
    setShowOverlay(false);
    setTimeout(() => setShowOverlay(true), 3000);
  }, []);

  const inList = show ? isInWatchlist(show.id, "tv") : false;

  // Track continue watching
  useEffect(() => {
    if (show) {
      const ep = episodes.data?.episodes?.find((e) => e.episode_number === Number(episode));
      upsert({
        id: show.id,
        type: "tv",
        title: show.name || "",
        poster_path: show.poster_path,
        backdrop_path: show.backdrop_path,
        season: Number(season),
        episode: Number(episode),
        episodeName: ep?.name,
      });
    }
  }, [show, season, episode, episodes.data]);

  const playEpisode = (s: number, e: number) => {
    setIframeError(false);
    setSearchParams({ s: String(s), e: String(e) });
  };

  // Auto play next episode
  const autoNext = () => {
    if (!episodes.data?.episodes) return;
    const epNum = Number(episode);
    const nextEp = episodes.data.episodes.find((e) => e.episode_number === epNum + 1);
    if (nextEp) {
      playEpisode(Number(season), nextEp.episode_number);
    }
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

  const embedUrl = `https://vidsrc.to/embed/tv/${show.id}/${season}/${episode}`;
  const currentEp = episodes.data?.episodes?.find((e) => e.episode_number === Number(episode));

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Player */}
      <div className="pt-16">
        <div className="relative w-full aspect-video bg-black">
          {iframeError ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <AlertTriangle className="h-10 w-10 text-destructive" />
              <p className="text-sm font-medium">Streaming source currently unavailable.</p>
              <Button variant="outline" size="sm" onClick={() => setIframeError(false)}>
                Retry
              </Button>
            </div>
          ) : (
            <>
              <iframe
                key={embedUrl}
                src={embedUrl}
                className="absolute inset-0 w-full h-full"
                allowFullScreen
                referrerPolicy="no-referrer"
                allow="autoplay; fullscreen; encrypted-media"
                onError={() => setIframeError(true)}
              />
              {showOverlay && (
                <div
                  className="absolute inset-0 z-10 cursor-pointer flex items-center justify-center"
                  onClick={dismissOverlay}
                >
                  <div className="bg-black/60 backdrop-blur-sm rounded-full p-5 transition-transform hover:scale-110">
                    <Play className="h-10 w-10 text-primary fill-primary" />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-1">{show.name}</h1>
        <p className="text-sm text-muted-foreground mb-1">
          Season {season}, Episode {episode}{currentEp ? `: ${currentEp.name}` : ""}
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed mb-5 max-w-3xl">
          {currentEp?.overview || show.overview}
        </p>

        <div className="flex gap-3 mb-8">
          <Button
            variant="outline"
            className="gap-2 border-border bg-secondary/50 hover:bg-secondary text-foreground"
            onClick={() =>
              toggle({
                id: show.id,
                type: "tv",
                title: show.name || "",
                poster_path: show.poster_path,
                backdrop_path: show.backdrop_path,
              })
            }
          >
            {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {inList ? "In Watchlist" : "Watchlist"}
          </Button>
        </div>

        {/* Season selector */}
        {show.seasons && show.seasons.length > 0 && (
          <div className="mb-6">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-3">
              {show.seasons
                .filter((s) => s.season_number > 0)
                .map((s) => (
                  <button
                    key={s.id}
                    onClick={() => playEpisode(s.season_number, 1)}
                    className={`flex-shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                      Number(season) === s.season_number
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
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
                    className={`flex gap-4 rounded-lg p-3 cursor-pointer transition-colors ${
                      isActive ? "bg-primary/10 ring-1 ring-primary" : "bg-card hover:bg-accent"
                    }`}
                  >
                    <div className="flex-shrink-0 w-32 sm:w-40 aspect-video rounded-md overflow-hidden bg-secondary relative">
                      {ep.still_path ? (
                        <img src={posterUrl(ep.still_path, "w300")} alt={ep.name} loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                          <Play className="h-6 w-6" />
                        </div>
                      )}
                      {isActive && (
                        <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                          <Play className="h-6 w-6 text-primary fill-primary" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground mb-1">
                        E{ep.episode_number}. {ep.name}
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-2">{ep.overview}</p>
                      {ep.runtime && <p className="text-xs text-muted-foreground mt-1">{ep.runtime} min</p>}
                    </div>
                  </div>
                );
              })}
        </div>

        {/* Similar */}
        {similar.data?.results && similar.data.results.length > 0 && (
          <MovieRow title="Recommended" movies={similar.data.results} />
        )}
      </div>
    </div>
  );
};

export default WatchTV;
