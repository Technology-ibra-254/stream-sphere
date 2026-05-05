import { useNavigate } from "react-router-dom";
import { Star, Play, Download } from "lucide-react";
import { posterUrl, type Movie } from "@/lib/tmdb";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { useInstallDialog } from "@/components/InstallAppDialog";
import { openUrl } from "@/lib/open-url";

interface MovieCardProps {
  movie: Movie;
}

const MovieCard = ({ movie }: MovieCardProps) => {
  const navigate = useNavigate();
  const isInstalledApp = useInstalledApp();
  const { openInstallDialog } = useInstallDialog();

  const title = movie.title || movie.name || "";
  const year = (movie.release_date || movie.first_air_date || "").slice(0, 4);
  const isTV = movie.media_type === "tv" || (!!movie.name && !movie.title);
  const detailPath = isTV ? `/series/${movie.id}` : `/movie/${movie.id}`;
  const watchPath = isTV ? `/watch/tv/${movie.id}` : `/watch/movie/${movie.id}`;

  const handleWatch = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(watchPath);
  };

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isInstalledApp) {
      const url = isTV
        ? `https://dl.vidsrc.vip/tv/${movie.id}/1/1`
        : `https://dl.vidsrc.vip/movie/${movie.id}`;
      openUrl(url);
    } else {
      openInstallDialog();
    }
  };

  return (
    <div
      onClick={() => navigate(detailPath)}
      className="group relative flex-shrink-0 w-[150px] sm:w-[170px] cursor-pointer [.grid_&]:w-full"
    >
      <div className="relative overflow-hidden rounded-xl aspect-[2/3] bg-secondary shadow-lg ring-1 ring-border/50 transition-all duration-300 group-hover:ring-primary/60 group-hover:shadow-primary/20 group-hover:shadow-2xl">
        <img
          src={posterUrl(movie.poster_path)}
          alt={title}
          loading="lazy"
          className="absolute inset-0 z-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
        />

        {/* Rating badge */}
        <div className="absolute top-2 left-2 z-20 flex items-center gap-1 rounded-full bg-background/80 backdrop-blur-md px-2 py-0.5 text-[10px] font-extrabold text-foreground shadow">
          <Star className="h-2.5 w-2.5 text-primary fill-primary" />
          {movie.vote_average.toFixed(1)}
        </div>

        {/* Permanent gradient at bottom for legibility */}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background/95 via-background/50 to-transparent pointer-events-none z-10" />

        {/* Title + actions overlay */}
        <div className="absolute inset-x-0 bottom-0 p-2.5 z-10">
          <p className="text-[13px] font-extrabold text-foreground line-clamp-1 mb-0.5 drop-shadow">
            {title}
          </p>
          {year && (
            <p className="text-[10px] font-bold text-muted-foreground mb-2">
              {year}{isTV ? " • Series" : ""}
            </p>
          )}
          <div className="flex gap-1.5">
            <button
              onClick={handleWatch}
              aria-label={`Watch ${title}`}
              className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-primary text-primary-foreground py-1.5 text-[11px] font-extrabold hover:bg-primary/90 transition-colors active:scale-95"
            >
              <Play className="h-3 w-3 fill-current" /> Watch
            </button>
            <button
              onClick={handleDownload}
              aria-label={`Download ${title}`}
              className="flex items-center justify-center rounded-lg bg-white text-black py-1.5 px-2 text-[11px] font-extrabold border border-white/80 hover:bg-white/90 transition-colors active:scale-95"
            >
              <Download className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MovieCard;
