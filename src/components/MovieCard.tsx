import { useNavigate } from "react-router-dom";
import { Star } from "lucide-react";
import { posterUrl, type Movie } from "@/lib/tmdb";

interface MovieCardProps {
  movie: Movie;
}

const MovieCard = ({ movie }: MovieCardProps) => {
  const navigate = useNavigate();

  const title = movie.title || movie.name || "";
  const year = (movie.release_date || movie.first_air_date || "").slice(0, 4);
  const isTV = movie.media_type === "tv" || (!!movie.name && !movie.title);
  const detailPath = isTV ? `/series/${movie.id}` : `/movie/${movie.id}`;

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
          className="absolute inset-0 z-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Rating badge */}
        <div className="absolute top-2 left-2 z-20 flex items-center gap-1 rounded-full bg-background/80 backdrop-blur-md px-2 py-0.5 text-[10px] font-extrabold text-foreground shadow">
          <Star className="h-2.5 w-2.5 text-primary fill-primary" />
          {movie.vote_average.toFixed(1)}
        </div>

        {/* Permanent gradient at bottom for legibility */}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-background/95 via-background/40 to-transparent pointer-events-none z-10" />

        {/* Title overlay */}
        <div className="absolute inset-x-0 bottom-0 p-3 z-20">
          <p className="text-sm font-extrabold text-foreground line-clamp-1 drop-shadow">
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
  );
};

export default MovieCard;
