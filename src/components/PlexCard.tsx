import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Star, Download } from "lucide-react";
import { motion } from "framer-motion";
import { encodeDetail, detailPathToId, type PlexItem } from "@/hooks/use-plexhd";
import { DownloadSheet } from "@/components/DownloadSheet";
import { useNetworkLogo } from "@/hooks/use-network-logo";
import { useTmdbPoster } from "@/hooks/use-tmdb-poster";
import { useTmdbMeta } from "@/hooks/use-tmdb-meta";


interface Props {
  item: PlexItem;
  /** Show enriched TMDB metadata (rating, year, runtime, genres) under the card. */
  showMeta?: boolean;
}

const PlexCard = ({ item, showMeta = false }: Props) => {
  const navigate = useNavigate();
  const [imgLoaded, setImgLoaded] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const isTV = item.type === 2;
  const year = (item.releaseDate || "").slice(0, 4);
  const to = isTV ? `/p/tv/${encodeDetail(item.detailPath)}` : `/p/movie/${encodeDetail(item.detailPath)}`;
  const plexRating = item.imdbRatingValue && Number(item.imdbRatingValue) > 0 ? Number(item.imdbRatingValue).toFixed(1) : null;
  const { logoUrl, fallback: network } = useNetworkLogo(item.title, isTV);
  const poster = useTmdbPoster(item.title, isTV, year, item.imageUrl);
  const meta = useTmdbMeta(showMeta ? item.title : undefined, isTV, year);
  const rating = meta?.rating ?? plexRating;
  const displayYear = meta?.year || year;



  return (
    <>
      <div
        onClick={() => navigate(to, { state: { item } })}
        className="keep-dark group relative flex-shrink-0 w-[150px] sm:w-[170px] cursor-pointer [.grid_&]:w-full"
      >
        <div className="relative overflow-hidden rounded-xl aspect-[2/3] bg-secondary shadow-lg ring-1 ring-border/50 transition-[box-shadow] duration-200 ease-out group-hover:ring-primary/60 group-hover:shadow-xl">

          {/* Shimmer skeleton shown until poster paints */}
          {(!poster || !imgLoaded) && (
            <div className="shimmer absolute inset-0 z-0" />
          )}
          {poster ? (
            <img
              src={poster}
              alt={item.title}
              loading="lazy"
              onLoad={() => setImgLoaded(true)}
              onError={(e) => {
                setImgLoaded(true);
                if (item.imageUrl && e.currentTarget.src !== item.imageUrl) e.currentTarget.src = item.imageUrl;
              }}
              className={`absolute inset-0 z-0 h-full w-full object-cover transition-all duration-500 group-hover:scale-105 ${imgLoaded ? "opacity-100" : "opacity-0"}`}
            />
          ) : (

            <div className="absolute inset-0 z-[1] flex items-center justify-center text-xs font-bold text-muted-foreground px-2 text-center">
              {item.title}
            </div>
          )}

          {rating && (
            <div className="absolute top-2 left-2 z-20 flex items-center gap-1 rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-extrabold text-foreground shadow">
              <Star className="h-2.5 w-2.5 text-primary fill-primary" />
              {rating}
            </div>
          )}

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



          <div className="keep-gradient absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/95 via-black/40 to-transparent pointer-events-none z-10" />

          <div className="absolute inset-x-0 bottom-0 p-3 z-20">
            <p className="text-sm font-extrabold text-white line-clamp-1">
              {item.title}
            </p>
            {displayYear && (
              <p className="text-[11px] font-bold text-white/70">
                {displayYear}{isTV ? " • Series" : ""}
              </p>
            )}
          </div>
        </div>

        {showMeta && (
          <div className="mt-1.5 space-y-1">
            <p className="text-[11px] font-bold text-muted-foreground">
              {[displayYear, meta?.runtime, meta?.seasons ? `${meta.seasons} Season${meta.seasons > 1 ? "s" : ""}` : null]
                .filter(Boolean)
                .join(" • ")}
            </p>
            {meta?.genres.length ? (
              <p className="line-clamp-1 text-[10px] font-semibold text-muted-foreground/80">
                {meta.genres.join(" · ")}
              </p>
            ) : null}
          </div>
        )}

        {/* Download label under the poster */}
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setDownloadOpen(true); }}
          className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-[3px] bg-secondary/70 py-1.5 text-[11px] font-black uppercase tracking-wide text-foreground/80 transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          <Download className="h-3.5 w-3.5" /> Download
        </button>
      </div>


      <DownloadSheet
        open={downloadOpen}
        onClose={() => setDownloadOpen(false)}
        tmdbId={detailPathToId(item.detailPath)}
        title={item.title}
        posterUrl={item.imageUrl}
        year={year}
        plexDetailPath={item.detailPath}
      />
    </>
  );
};

export default PlexCard;

export const AnimatedPlexCard = ({ item, index = 0, showMeta = false }: { item: PlexItem; index?: number; showMeta?: boolean }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.25, delay: (index % 12) * 0.02 }}
    className="w-full"
  >
    <PlexCard item={item} showMeta={showMeta} />
  </motion.div>
);
