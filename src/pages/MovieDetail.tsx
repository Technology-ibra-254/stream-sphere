import { useParams, useNavigate } from "react-router-dom";
import { Play, Plus, Check, Star, Clock, Calendar, Download } from "lucide-react";
import { motion } from "framer-motion";
import { useWatchlist } from "@/hooks/use-watchlist";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import MovieRow from "@/components/MovieRow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMovieDetails, useMovieCredits, useMovieVideos, useSimilarMovies } from "@/hooks/use-tmdb";
import { backdropUrl, posterUrl } from "@/lib/tmdb";
import { openUrl } from "@/lib/open-url";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { useInstallDialog } from "@/components/InstallAppDialog";

const MovieDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: movie, isLoading } = useMovieDetails(id!);
  const { toggle, isInWatchlist } = useWatchlist();
  const { data: credits } = useMovieCredits(id!);
  const { data: videos } = useMovieVideos(id!);
  const similar = useSimilarMovies(id!);
  const isInstalledApp = useInstalledApp();
  const { openInstallDialog } = useInstallDialog();

  const trailer = videos?.results?.find((v) => v.type === "Trailer" && v.site === "YouTube");

  const handleDownload = () => {
    if (isInstalledApp) {
      openUrl(`https://dl.vidsrc.vip/movie/${movie!.id}`);
    } else {
      openInstallDialog();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-20 px-4"><Skeleton className="h-[60vh] w-full rounded-lg" /></div>
      </div>
    );
  }

  if (!movie) return null;

  const year = (movie.release_date || "").slice(0, 4);
  const hours = Math.floor((movie.runtime || 0) / 60);
  const mins = (movie.runtime || 0) % 60;

  return (
    <div className="relative min-h-screen bg-background">
      {(movie.backdrop_path || movie.poster_path) && (
        <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
          {movie.backdrop_path && (
            <img src={`https://image.tmdb.org/t/p/original${movie.backdrop_path}`} alt="" className="hidden sm:block absolute inset-0 h-full w-full object-cover object-center" />
          )}
          <img src={movie.poster_path ? `https://image.tmdb.org/t/p/w780${movie.poster_path}` : `https://image.tmdb.org/t/p/original${movie.backdrop_path}`} alt="" className={`${movie.backdrop_path ? "sm:hidden" : ""} absolute inset-0 h-full w-full object-cover object-top`} />
          <div className="absolute inset-0 backdrop-blur-xl" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/55 to-background/80" />
        </div>
      )}
      <Navbar />

      <div className="relative h-[60vh] min-h-[400px]">
        <img src={backdropUrl(movie.backdrop_path, "original")} alt={movie.title} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-transparent" />
      </div>

      <div className="relative z-10 -mt-48 px-4 sm:px-6 max-w-7xl mx-auto pb-24">
        <div className="flex flex-col sm:flex-row gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex-shrink-0 w-48 sm:w-56 mx-auto sm:mx-0">
            <img src={posterUrl(movie.poster_path)} alt={movie.title} className="w-full rounded-xl shadow-2xl" />
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="flex-1 min-w-0">
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">{movie.title}</h1>
            {movie.tagline && <p className="text-sm text-muted-foreground italic mb-4">"{movie.tagline}"</p>}

            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mb-4">
              <span className="flex items-center gap-1 text-primary font-semibold"><Star className="h-4 w-4 fill-primary" /> {movie.vote_average.toFixed(1)}</span>
              {year && <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {year}</span>}
              {movie.runtime > 0 && <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {hours}h {mins}m</span>}
            </div>

            <div className="flex flex-wrap gap-2 mb-5">
              {movie.genres?.map((g) => (
                <span key={g.id} className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">{g.name}</span>
              ))}
            </div>

            <p className="text-sm text-muted-foreground leading-relaxed mb-6 max-w-2xl">{movie.overview}</p>

            <div className="flex flex-wrap gap-3 mb-8">
              <Button onClick={() => navigate(`/watch/movie/${movie.id}`)} className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold">
                <Play className="h-4 w-4 fill-current" /> Stream Now
              </Button>
              <Button variant="outline" className="gap-2 border-transparent bg-white text-black hover:bg-white/90 font-extrabold" onClick={() => toggle({ id: movie.id, type: "movie", title: movie.title || movie.name || "", poster_path: movie.poster_path, backdrop_path: movie.backdrop_path })}>
                {isInWatchlist(movie.id, "movie") ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {isInWatchlist(movie.id, "movie") ? "In Watchlist" : "Watchlist"}
              </Button>
              <Button className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold" onClick={handleDownload}>
                <Download className="h-4 w-4" /> Download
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

        {credits?.cast && credits.cast.length > 0 && (
          <div className="mt-10">
            <h3 className="text-lg font-bold text-foreground mb-4">Cast</h3>
            <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2">
              {credits.cast.slice(0, 12).map((person) => (
                <div key={person.id} className="flex-shrink-0 w-20 text-center">
                  <div className="w-20 h-20 rounded-full overflow-hidden bg-secondary mb-2 mx-auto">
                    <img src={posterUrl(person.profile_path, "w185")} alt={person.name} loading="lazy" className="h-full w-full object-cover" />
                  </div>
                  <p className="text-xs text-foreground font-medium truncate">{person.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{person.character}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {similar.data?.results && similar.data.results.length > 0 && (
          <div className="mt-10"><MovieRow title="Similar Movies" movies={similar.data.results} /></div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default MovieDetail;
