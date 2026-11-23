import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Star } from "lucide-react";
import { posterUrl, type Movie } from "@/lib/tmdb";
import { useNetworkLogo } from "@/hooks/use-network-logo";
import { useAuth } from "@/contexts/AuthContext";


interface MovieCardProps {
  movie: Movie;
}

const MovieCard = ({ movie }: MovieCardProps) => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [imgLoaded, setImgLoaded] = useState(false);

  const title = movie.title || movie.name || "";
  const year = (movie.release_date || movie.first_air_date || "").slice(0, 4);
  const isTV = movie.media_type === "tv" || (!!movie.name && !movie.title);
  const detailPath = isTV ? `/series/${movie.id}` : `/movie/${movie.id}`;
  const poster = posterUrl(movie.poster_path);
  const { logoUrl, fallback: network } = useNetworkLogo(title, isTV);
  const openMovie = () => {
    if (authLoading) return;
    navigate(user ? detailPath : "/profile?view=signin");
  };

  return (
    <>
      <div
        onClick={openMovie}
        className="card-cinematic-lift group relative flex-shrink-0 w-[150px] sm:w-[170px] cursor-pointer [.grid_&]:w-full"
      >
        <div className="relative overflow-hidden rounded-[3px] aspect-[2/3] bg-secondary shadow-md transition-transform duration-200 ease-out">
          {!imgLoaded && <div className="shimmer absolute inset-0 z-0" />}
          <img
            src={poster}
            alt={title}
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgLoaded(true)}
            className={`absolute inset-0 z-0 h-full w-full object-cover transition-all duration-500 group-hover:scale-105 ${imgLoaded ? "opacity-100" : "opacity-0"}`}
          />

          {/* Rating badge */}
          <div className="absolute top-2 left-2 z-20 flex items-center gap-1 rounded-full bg-black/80 px-2 py-0.5 text-[10px] font-extrabold text-white shadow">
            <Star className="h-2.5 w-2.5 text-primary fill-primary" />
            {movie.vote_average.toFixed(1)}
          </div>

          {/* Original network / studio logo */}
          {logoUrl ? (
            <span className="absolute top-2 right-2 z-30 flex h-8 w-8 items-center justify-center p-1">
              <img src={logoUrl} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
            </span>
          ) : network ? (
            <span
              className={`keep-dark absolute top-2 right-2 z-30 flex h-8 min-w-8 items-center justify-center rounded-md px-2 ${network.bg} ring-1 ring-white/20 text-[11px] ${network.font}`}
              style={{ color: network.color }}
              aria-label={network.name}
              title={network.name}
            >
              {network.mark}
            </span>
          ) : null}



          {/* Permanent gradient at bottom for legibility */}
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-background/95 via-background/40 to-transparent pointer-events-none z-10" />

          {/* Title overlay */}
          <div className="absolute inset-x-0 bottom-0 p-3 z-20">
            <p className="text-sm font-extrabold text-foreground line-clamp-1">
              {title}
            </p>
            {year && (
              <p className="text-[11px] font-bold text-muted-foreground">
                {year}{isTV ? " • Series" : ""}
              </p>
            )}
          </div>
        </div>

      </div>
    </>
  );
};

export default MovieCard;
