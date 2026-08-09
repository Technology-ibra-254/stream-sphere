import { useNavigate } from "react-router-dom";
import { useState, useMemo } from "react";
import { Star, Download, Check } from "lucide-react";
import { posterUrl, type Movie } from "@/lib/tmdb";
import { DownloadSheet } from "@/components/DownloadSheet";
import { useDownloads } from "@/hooks/use-downloads";
import { useNetworkLogo } from "@/hooks/use-network-logo";


interface MovieCardProps {
  movie: Movie;
}

const MovieCard = ({ movie }: MovieCardProps) => {
  const navigate = useNavigate();
  const downloads = useDownloads();
  const [showDownload, setShowDownload] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const title = movie.title || movie.name || "";
  const year = (movie.release_date || movie.first_air_date || "").slice(0, 4);
  const isTV = movie.media_type === "tv" || (!!movie.name && !movie.title);
  const detailPath = isTV ? `/series/${movie.id}` : `/movie/${movie.id}`;
  const poster = posterUrl(movie.poster_path);
  const { logoUrl, fallback: network } = useNetworkLogo(title, isTV);


  const isDownloaded = useMemo(
    () => downloads.some((d) => d.tmdbId === movie.id && d.status === "done"),
    [downloads, movie.id]
  );

  return (
    <>
      <div
        onClick={() => navigate(detailPath)}
        className="group relative flex-shrink-0 w-[150px] sm:w-[170px] cursor-pointer [.grid_&]:w-full"
      >
        <div className="relative overflow-hidden rounded-xl aspect-[2/3] bg-secondary shadow-lg ring-1 ring-border/50 transition-all duration-300 group-hover:ring-primary/60 group-hover:shadow-primary/20 group-hover:shadow-2xl">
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
          <div className="absolute top-2 left-2 z-20 flex items-center gap-1 rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-extrabold text-foreground shadow">
            <Star className="h-2.5 w-2.5 text-primary fill-primary" />
            {movie.vote_average.toFixed(1)}
          </div>

          {/* Original network / studio logo */}
          {logoUrl ? (
            <span className="absolute top-2 right-2 z-30 flex h-8 w-8 items-center justify-center rounded-md bg-white/90 p-1 ring-1 ring-black/10 shadow">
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

        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setShowDownload(true); }}
          className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-md bg-secondary/70 py-1.5 text-[11px] font-black uppercase tracking-wide text-foreground/80 transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          {isDownloaded ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
          {isDownloaded ? "Downloaded" : "Download"}
        </button>
      </div>


      <DownloadSheet
        open={showDownload}
        onClose={() => setShowDownload(false)}
        tmdbId={movie.id}
        title={title}
        posterUrl={poster}
        year={year}
      />
    </>
  );
};

export default MovieCard;
