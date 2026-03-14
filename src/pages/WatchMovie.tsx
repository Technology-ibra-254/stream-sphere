import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Check, Download, AlertTriangle, Play } from "lucide-react";
import Navbar from "@/components/Navbar";
import MovieRow from "@/components/MovieRow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMovieDetails, useSimilarMovies } from "@/hooks/use-tmdb";
import { useWatchlist, useContinueWatching } from "@/hooks/use-watchlist";

const WatchMovie = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: movie, isLoading } = useMovieDetails(id!);
  const similar = useSimilarMovies(id!);
  const { toggle, isInWatchlist } = useWatchlist();
  const { upsert } = useContinueWatching();
  const [iframeError, setIframeError] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);

  const dismissOverlay = useCallback(() => {
    setShowOverlay(false);
    // Re-enable overlay after 3s to catch delayed ad popups
    setTimeout(() => setShowOverlay(true), 3000);
  }, []);

  const inList = movie ? isInWatchlist(movie.id, "movie") : false;

  // Track continue watching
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
  const embedUrl = `https://vidsrc.to/embed/movie/${movie.id}`;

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

        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">{title}</h1>
        <p className="text-sm text-muted-foreground leading-relaxed mb-5 max-w-3xl">{movie.overview}</p>

        <div className="flex gap-3 mb-8">
          <Button
            variant="outline"
            className="gap-2 border-border bg-secondary/50 hover:bg-secondary text-foreground"
            onClick={() =>
              toggle({
                id: movie.id,
                type: "movie",
                title,
                poster_path: movie.poster_path,
                backdrop_path: movie.backdrop_path,
              })
            }
          >
            {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {inList ? "In Watchlist" : "Watchlist"}
          </Button>
          <Button
            variant="outline"
            className="gap-2 border-border bg-secondary/50 hover:bg-secondary text-foreground"
            onClick={() => window.open(embedUrl, "_blank")}
          >
            <Download className="h-4 w-4" /> Download
          </Button>
        </div>

        {/* Similar */}
        {similar.data?.results && similar.data.results.length > 0 && (
          <MovieRow title="Recommended" movies={similar.data.results} />
        )}
      </div>
    </div>
  );
};

export default WatchMovie;
