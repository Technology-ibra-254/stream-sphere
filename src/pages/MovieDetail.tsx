import { useParams, useNavigate } from "react-router-dom";
import { Play, Plus, Check, Download } from "lucide-react";
import { motion } from "framer-motion";
import { useWatchlist } from "@/hooks/use-watchlist";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import MovieRow from "@/components/MovieRow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMovieDetails, useMovieVideos, useSimilarMovies } from "@/hooks/use-tmdb";
import { backdropUrl, posterUrl } from "@/lib/tmdb";
import { openUrl } from "@/lib/open-url";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { useInstallDialog } from "@/components/InstallAppDialog";

const TrailerHero = ({ youtubeId, fallback, title }: { youtubeId?: string; fallback: string; title: string }) => {
  if (!youtubeId) {
    return (
      <div className="relative w-full aspect-[4/3] sm:aspect-video bg-black overflow-hidden">
        <img src={fallback} alt={title} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" />
      </div>
    );
  }
  return (
    <div className="relative w-full aspect-[4/3] sm:aspect-video bg-background overflow-hidden">
      {/* Scale large enough to push YouTube logo & chrome outside the visible frame */}
      <div className="absolute inset-0 scale-[1.6] origin-center pointer-events-none">
        <iframe
          src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=0&controls=0&modestbranding=1&showinfo=0&rel=0&iv_load_policy=3&disablekb=1&fs=0&playsinline=1&loop=1&playlist=${youtubeId}`}
          title={title}
          className="absolute inset-0 h-full w-full"
          allow="autoplay; encrypted-media"
          frameBorder={0}
        />
      </div>
      {/* Soft gradients only — no opaque black box */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-background/60 to-transparent" />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background via-background/70 to-transparent" />
    </div>
  );
};

const MovieDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: movie, isLoading } = useMovieDetails(id!);
  const { toggle, isInWatchlist } = useWatchlist();
  const { data: videos } = useMovieVideos(id!);
  const similar = useSimilarMovies(id!);
  const isInstalledApp = useInstalledApp();
  const { openInstallDialog } = useInstallDialog();

  const trailer =
    videos?.results?.find((v) => v.type === "Trailer" && v.site === "YouTube") ||
    videos?.results?.find((v) => v.site === "YouTube");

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
        <div className="pt-16"><Skeleton className="w-full aspect-video" /></div>
      </div>
    );
  }

  if (!movie) return null;

  const year = (movie.release_date || "").slice(0, 4);
  const rating = (movie as any).adult ? "18+" : "PG";
  const inList = isInWatchlist(movie.id, "movie");
  const runtimeLabel = movie.runtime ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m` : null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="pt-16">
        <TrailerHero
          youtubeId={trailer?.key}
          fallback={backdropUrl(movie.backdrop_path, "original") || posterUrl(movie.poster_path)}
          title={movie.title || ""}
        />
      </div>

      <div className="max-w-2xl mx-auto px-5 -mt-6 relative z-10 pb-28">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          {/* iBlix logo */}
          <div className="mb-3">
            <span className="text-primary font-black tracking-tighter text-xl sm:text-2xl">
              iBlix
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground leading-tight mb-3">
            {movie.title}
          </h1>

          <div className="flex items-center gap-3 text-sm text-muted-foreground mb-6">
            {year && <span className="font-medium">{year}</span>}
            <span className="px-1.5 py-0.5 bg-secondary text-foreground text-xs font-bold rounded-sm">
              {rating}
            </span>
            {runtimeLabel && <span>{runtimeLabel}</span>}
            {movie.vote_average > 0 && (
              <span className="text-primary font-semibold">★ {movie.vote_average.toFixed(1)}</span>
            )}
          </div>

          {/* Play button — white */}
          <button
            onClick={() => navigate(`/watch/movie/${movie.id}`)}
            className="w-full flex items-center justify-center gap-2 bg-white text-black font-bold py-3 rounded-md mb-3 hover:bg-white/90 transition-colors"
          >
            <Play className="h-5 w-5 fill-current" />
            Play
          </button>

          {/* Download button — dark */}
          <button
            onClick={handleDownload}
            className="w-full flex items-center justify-center gap-2 bg-secondary text-foreground font-bold py-3 rounded-md mb-3 hover:bg-secondary/80 transition-colors"
          >
            <Download className="h-5 w-5" />
            Download
          </button>

          {/* Watchlist */}
          <button
            onClick={() =>
              toggle({
                id: movie.id,
                type: "movie",
                title: movie.title || "",
                poster_path: movie.poster_path,
                backdrop_path: movie.backdrop_path,
              })
            }
            className="w-full flex items-center justify-center gap-2 bg-transparent border border-border text-foreground font-bold py-3 rounded-md mb-6 hover:bg-secondary/40 transition-colors"
          >
            {inList ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            {inList ? "In Watchlist" : "My List"}
          </button>

          <p className="text-sm sm:text-base text-foreground/90 leading-relaxed">
            {movie.overview}
          </p>

          {movie.genres && movie.genres.length > 0 && (
            <p className="text-xs text-muted-foreground mt-4">
              <span className="text-muted-foreground/70">Genres: </span>
              {movie.genres.map((g) => g.name).join(", ")}
            </p>
          )}
        </motion.div>

        {similar.data?.results && similar.data.results.length > 0 && (
          <div className="mt-10 -mx-5">
            <MovieRow title="More Like This" movies={similar.data.results} />
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

export default MovieDetail;
