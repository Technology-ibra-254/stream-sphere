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
  const path = isTV ? `/series/${movie.id}` : `/movie/${movie.id}`;

  return (
    <div
      onClick={() => navigate(path)}
      className="group relative flex-shrink-0 w-[140px] sm:w-[160px] cursor-pointer [.grid_&]:w-full"
    >
      <div className="relative overflow-hidden rounded-lg aspect-[2/3] bg-secondary">
        <img
          src={posterUrl(movie.poster_path)}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <div className="absolute bottom-0 left-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <p className="text-xs font-semibold text-foreground truncate">{title}</p>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="h-3 w-3 text-primary fill-primary" />
            <span>{movie.vote_average.toFixed(1)}</span>
            {year && <span>· {year}</span>}
          </div>
        </div>
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground truncate group-hover:text-foreground transition-colors sm:hidden">
        {title}
      </p>
    </div>
  );
};

export default MovieCard;
