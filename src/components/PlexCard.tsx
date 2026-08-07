import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Star, Download } from "lucide-react";
import { motion } from "framer-motion";
import { encodeDetail, detailPathToId, type PlexItem } from "@/hooks/use-plexhd";
import { DownloadSheet } from "@/components/DownloadSheet";

interface Props {
  item: PlexItem;
}

const PlexCard = ({ item }: Props) => {
  const navigate = useNavigate();
  const [imgLoaded, setImgLoaded] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const isTV = item.type === 2;
  const year = (item.releaseDate || "").slice(0, 4);
  const to = isTV ? `/p/tv/${encodeDetail(item.detailPath)}` : `/p/movie/${encodeDetail(item.detailPath)}`;
  const rating = item.imdbRatingValue && Number(item.imdbRatingValue) > 0 ? Number(item.imdbRatingValue).toFixed(1) : null;

  return (
    <>
      <div
        onClick={() => navigate(to, { state: { item } })}
        className="group relative flex-shrink-0 w-[150px] sm:w-[170px] cursor-pointer [perspective:1000px] [.grid_&]:w-full"
      >
        <div className="relative overflow-hidden rounded-xl aspect-[2/3] bg-secondary shadow-lg ring-1 ring-border/50 transition-[transform,box-shadow,filter] duration-300 ease-out will-change-transform [transform-style:preserve-3d] group-hover:ring-primary/60 group-hover:shadow-2xl group-hover:shadow-primary/25 group-hover:[transform:perspective(1000px)_rotateX(6deg)_rotateY(-6deg)_translateY(-6px)_scale(1.04)] group-active:[transform:perspective(1000px)_rotateX(3deg)_scale(0.97)] group-active:duration-150">
          {/* Glare sweep — sells the 3D tilt on hover/press */}
          <div className="pointer-events-none absolute -inset-x-1/2 inset-y-0 z-30 -translate-x-full skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 transition-all duration-700 group-hover:translate-x-full group-hover:opacity-100" />

          {/* Shimmer skeleton shown until poster paints */}
          {(!item.imageUrl || !imgLoaded) && (
            <div className="absolute inset-0 z-0 animate-pulse bg-gradient-to-br from-muted/60 via-secondary to-muted/40" />
          )}
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.title}
              loading="lazy"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgLoaded(true)}
              className={`absolute inset-0 z-0 h-full w-full object-cover transition-all duration-500 group-hover:scale-105 ${imgLoaded ? "opacity-100" : "opacity-0"}`}
            />
          ) : (
            <div className="absolute inset-0 z-[1] flex items-center justify-center text-xs font-bold text-muted-foreground px-2 text-center">
              {item.title}
            </div>
          )}

          {rating && (
            <div className="absolute top-2 left-2 z-20 flex items-center gap-1 rounded-full bg-background/80 backdrop-blur-md px-2 py-0.5 text-[10px] font-extrabold text-foreground shadow">
              <Star className="h-2.5 w-2.5 text-primary fill-primary" />
              {rating}
            </div>
          )}

          {/* Download button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDownloadOpen(true);
            }}
            aria-label={`Download ${item.title}`}
            className="absolute top-2 right-2 z-30 flex h-8 w-8 items-center justify-center rounded-full bg-background/85 text-foreground shadow backdrop-blur-md transition-all duration-200 hover:scale-110 hover:bg-primary hover:text-primary-foreground"
          >
            <Download className="h-4 w-4" />
          </button>

          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-background/95 via-background/40 to-transparent pointer-events-none z-10" />

          <div className="absolute inset-x-0 bottom-0 p-3 z-20">
            <p className="text-sm font-extrabold text-foreground line-clamp-1 drop-shadow">
              {item.title}
            </p>
            {year && (
              <p className="text-[11px] font-bold text-muted-foreground">
                {year}{isTV ? " • Series" : ""}
              </p>
            )}
          </div>
        </div>

        {/* Download label under the poster */}
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setDownloadOpen(true); }}
          className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-md bg-secondary/70 py-1.5 text-[11px] font-black uppercase tracking-wide text-foreground/80 transition-colors hover:bg-primary hover:text-primary-foreground"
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

export const AnimatedPlexCard = ({ item, index = 0 }: { item: PlexItem; index?: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.25, delay: (index % 12) * 0.02 }}
    className="w-full"
  >
    <PlexCard item={item} />
  </motion.div>
);
