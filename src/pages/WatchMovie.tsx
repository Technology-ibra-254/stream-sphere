import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUp, Plus, Check, Download } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import MovieRow from "@/components/MovieRow";
import VideoPlayer from "@/components/VideoPlayer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMovieDetails, useSimilarMovies } from "@/hooks/use-tmdb";
import { useWatchlist, useContinueWatching } from "@/hooks/use-watchlist";
import { posterUrl } from "@/lib/tmdb";
import { DownloadSheet } from "@/components/DownloadSheet";

const WatchMovie = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: movie, isLoading } = useMovieDetails(id!);
  const similar = useSimilarMovies(id!);
  const { toggle, isInWatchlist } = useWatchlist();
  const { upsert } = useContinueWatching();
  const inList = movie ? isInWatchlist(movie.id, "movie") : false;
  const [showTop, setShowTop] = useState(false);
  const [showDownload, setShowDownload] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 300);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (movie) {
      upsert({
        id: movie.id,
        type: "movie",
        title: movie.title || movie.name || "",
        poster_path: movie.poster_path,
        backdrop_path: movie.backdrop_path,
      });
    }
  }, [movie?.id]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-16"><Skeleton className="w-full aspect-video" /></div>
      </div>
    );
  }

  if (!movie) return null;

  const title = movie.title || movie.name || "";
  const poster = posterUrl(movie.poster_path);

  return (
    <div className="relative min-h-screen bg-background">
      {(movie.backdrop_path || movie.poster_path) && (
        <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
          {/* Desktop / wide: backdrop preferred. Mobile / portrait: poster preferred to avoid awkward crops. */}
          {movie.backdrop_path && (
            <img
              src={`https://image.tmdb.org/t/p/original${movie.backdrop_path}`}
              alt=""
              className="hidden sm:block absolute inset-0 h-full w-full object-cover object-center"
            />
          )}
          <img
            src={movie.poster_path ? `https://image.tmdb.org/t/p/w780${movie.poster_path}` : `https://image.tmdb.org/t/p/original${movie.backdrop_path}`}
            alt=""
            className={`${movie.backdrop_path ? "sm:hidden" : ""} absolute inset-0 h-full w-full object-cover object-top`}
          />
          {/* Safe-area gradient overlays — keep edges legible on any aspect ratio */}
          <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/85 to-background" />
          <div className="absolute inset-x-0 top-0 h-[env(safe-area-inset-top)] bg-background" />
          <div className="absolute inset-x-0 bottom-0 h-[env(safe-area-inset-bottom)] bg-background" />
          <div className="absolute inset-0 backdrop-blur-md bg-background/40" />
        </div>
      )}
      <Navbar />
      <div className="pt-16">
        <VideoPlayer tmdbId={movie.id} type="movie" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">{title}</h1>
        <p className="text-sm text-muted-foreground leading-relaxed mb-5 max-w-3xl">{movie.overview}</p>

        <div className="flex flex-wrap gap-3 mb-8">
          <Button
            variant="outline"
            className="gap-2 border-transparent bg-white text-black hover:bg-white/90 font-extrabold"
            onClick={() => toggle({ id: movie.id, type: "movie", title, poster_path: movie.poster_path, backdrop_path: movie.backdrop_path })}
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

        {similar.data?.results && similar.data.results.length > 0 && (
          <MovieRow title="Recommended" movies={similar.data.results} />
        )}
      </div>

      <DownloadSheet
        open={showDownload}
        onClose={() => setShowDownload(false)}
        title={title}
        posterUrl={poster}
        downloadUrl={`https://dl.vidsrc.vip/movie/${movie.id}`}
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

export default WatchMovie;
