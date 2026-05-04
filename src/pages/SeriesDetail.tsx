import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Play, Plus, Check, Star, Calendar, Download } from "lucide-react";
import { motion } from "framer-motion";
import { useWatchlist } from "@/hooks/use-watchlist";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import MovieRow from "@/components/MovieRow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTVDetails, useTVCredits, useTVVideos, useSimilarTV, useSeasonEpisodes } from "@/hooks/use-tmdb";
import { backdropUrl, posterUrl } from "@/lib/tmdb";

const SeriesDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: show, isLoading } = useTVDetails(id!);
  const { toggle, isInWatchlist } = useWatchlist();
  const { data: credits } = useTVCredits(id!);
  const { data: videos } = useTVVideos(id!);
  const similar = useSimilarTV(id!);
  const [selectedSeason, setSelectedSeason] = useState("1");
  const episodes = useSeasonEpisodes(id!, selectedSeason);

  const trailer = videos?.results?.find((v) => v.type === "Trailer" && v.site === "YouTube");

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-20 px-4"><Skeleton className="h-[60vh] w-full rounded-lg" /></div>
      </div>
    );
  }

  if (!show) return null;
  const year = (show.first_air_date || "").slice(0, 4);

  return (
    <div className="relative min-h-screen bg-background">
      {(show.backdrop_path || show.poster_path) && (
        <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
          {show.backdrop_path && (
            <img src={`https://image.tmdb.org/t/p/original${show.backdrop_path}`} alt="" className="hidden sm:block absolute inset-0 h-full w-full object-cover object-center" />
          )}
          <img src={show.poster_path ? `https://image.tmdb.org/t/p/w780${show.poster_path}` : `https://image.tmdb.org/t/p/original${show.backdrop_path}`} alt="" className={`${show.backdrop_path ? "sm:hidden" : ""} absolute inset-0 h-full w-full object-cover object-top`} />
          <div className="absolute inset-0 backdrop-blur-md" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/10 via-background/25 to-background/60" />
        </div>
      )}
      <Navbar />

      <div className="relative h-[60vh] min-h-[400px]">
        <img src={backdropUrl(show.backdrop_path, "original")} alt={show.name} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-transparent" />
      </div>

      <div className="relative z-10 -mt-48 px-4 sm:px-6 max-w-7xl mx-auto pb-24">
        <div className="flex flex-col sm:flex-row gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex-shrink-0 w-48 sm:w-56 mx-auto sm:mx-0">
            <img src={posterUrl(show.poster_path)} alt={show.name} className="w-full rounded-xl shadow-2xl" />
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="flex-1 min-w-0">
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">{show.name}</h1>
            {show.tagline && <p className="text-sm text-muted-foreground italic mb-4">"{show.tagline}"</p>}

            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mb-4">
              <span className="flex items-center gap-1 text-primary font-semibold"><Star className="h-4 w-4 fill-primary" /> {show.vote_average.toFixed(1)}</span>
              {year && <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {year}</span>}
              {show.number_of_seasons && <span>{show.number_of_seasons} Season{show.number_of_seasons > 1 ? "s" : ""}</span>}
            </div>

            <div className="flex flex-wrap gap-2 mb-5">
              {show.genres?.map((g) => (
                <span key={g.id} className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">{g.name}</span>
              ))}
            </div>

            <p className="text-sm text-muted-foreground leading-relaxed mb-6 max-w-2xl">{show.overview}</p>

            <div className="flex flex-wrap gap-3 mb-8">
              <Button onClick={() => navigate(`/watch/tv/${show.id}?s=1&e=1`)} className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
                <Play className="h-4 w-4 fill-current" /> Watch Now
              </Button>
              <Button variant="outline" className="gap-2 border-border bg-secondary/50 hover:bg-secondary text-foreground" onClick={() => toggle({ id: show.id, type: "tv", title: show.name || "", poster_path: show.poster_path, backdrop_path: show.backdrop_path })}>
                {isInWatchlist(show.id, "tv") ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {isInWatchlist(show.id, "tv") ? "In Watchlist" : "Watchlist"}
              </Button>
            </div>

            {trailer && (
              <div className="mb-8">
                <h3 className="text-lg font-bold text-foreground mb-3">Trailer</h3>
                <div className="aspect-video max-w-2xl rounded-xl overflow-hidden bg-secondary">
                  <iframe src={`https://www.youtube.com/embed/${trailer.key}`} title={trailer.name} allowFullScreen className="h-full w-full" />
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* Seasons & Episodes */}
        {show.seasons && show.seasons.length > 0 && (
          <div className="mt-10">
            <h3 className="text-lg font-bold text-foreground mb-4">Episodes</h3>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-3 mb-4">
              {show.seasons.filter((s) => s.season_number > 0).map((s) => (
                <button key={s.id} onClick={() => setSelectedSeason(String(s.season_number))} className={`flex-shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${selectedSeason === String(s.season_number) ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
                  Season {s.season_number}
                </button>
              ))}
            </div>
            <div className="space-y-3">
              {episodes.isLoading
                ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)
                : episodes.data?.episodes?.map((ep) => (
                    <motion.div key={ep.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={() => navigate(`/watch/tv/${id}?s=${selectedSeason}&e=${ep.episode_number}`)} className="flex gap-4 rounded-lg bg-card p-3 hover:bg-accent transition-colors cursor-pointer">
                      <div className="flex-shrink-0 w-32 sm:w-40 aspect-video rounded-md overflow-hidden bg-secondary">
                        {ep.still_path ? <img src={posterUrl(ep.still_path, "w300")} alt={ep.name} loading="lazy" className="h-full w-full object-cover" /> : <div className="h-full w-full flex items-center justify-center text-muted-foreground"><Play className="h-6 w-6" /></div>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground mb-1">E{ep.episode_number}. {ep.name}</p>
                        <p className="text-xs text-muted-foreground line-clamp-2">{ep.overview}</p>
                        {ep.runtime && <p className="text-xs text-muted-foreground mt-1">{ep.runtime} min</p>}
                      </div>
                    </motion.div>
                  ))}
            </div>
          </div>
        )}

        {credits?.cast && credits.cast.length > 0 && (
          <div className="mt-10">
            <h3 className="text-lg font-bold text-foreground mb-4">Cast</h3>
            <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2">
              {credits.cast.slice(0, 12).map((person) => (
                <div key={person.id} className="flex-shrink-0 w-20 text-center">
                  <div className="w-20 h-20 rounded-full overflow-hidden bg-secondary mb-2 mx-auto"><img src={posterUrl(person.profile_path, "w185")} alt={person.name} loading="lazy" className="h-full w-full object-cover" /></div>
                  <p className="text-xs text-foreground font-medium truncate">{person.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{person.character}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {similar.data?.results && similar.data.results.length > 0 && (
          <div className="mt-10"><MovieRow title="Similar Series" movies={similar.data.results} /></div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default SeriesDetail;
