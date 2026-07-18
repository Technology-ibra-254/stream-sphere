import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Plus, Star, TrendingUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { encodeDetail, type PlexItem } from "@/hooks/use-plexhd";

export type HeroBadge = "Latest" | "Trending" | "Popular";
export interface HeroSlide {
  item: PlexItem;
  badge: HeroBadge;
}

interface Props {
  items: HeroSlide[];
}

const BADGE_LABEL: Record<HeroBadge, string> = {
  Latest: "New Release",
  Trending: "Trending Now",
  Popular: "Popular Now",
};

const PlexHero = ({ items: allItems }: Props) => {
  const [current, setCurrent] = useState(0);
  const navigate = useNavigate();

  const items = allItems.slice(0, 10);

  useEffect(() => {
    if (!items.length) return;
    const id = setInterval(() => setCurrent((p) => (p + 1) % items.length), 6000);
    return () => clearInterval(id);
  }, [items.length]);

  if (!allItems.length) {
    return (
      <div className="relative z-0 w-full pt-24 sm:pt-20">
        <div className="px-4 pt-3">
          <div className="w-full aspect-[16/11] rounded-2xl bg-gradient-to-br from-muted/60 via-secondary to-muted/40 animate-pulse ring-1 ring-white/10" />
        </div>
      </div>
    );
  }

  if (!items.length) return null;

  const slide = items[current];
  const item = slide.item;
  const badge = slide.badge;
  const isTV = item.type === 2;
  const year = (item.releaseDate || "").slice(0, 4);
  const genres = (item.genre || "").split(",").map((g) => g.trim()).filter(Boolean).slice(0, 3);
  const rating = item.imdbRatingValue && Number(item.imdbRatingValue) > 0 ? Number(item.imdbRatingValue).toFixed(1) : null;

  const detailTo = (i: PlexItem) =>
    i.type === 2 ? `/p/tv/${encodeDetail(i.detailPath)}` : `/p/movie/${encodeDetail(i.detailPath)}`;
  const watchTo = (i: PlexItem) =>
    i.type === 2
      ? `/p/watch/tv/${encodeDetail(i.detailPath)}?s=1&e=1`
      : `/p/watch/movie/${encodeDetail(i.detailPath)}`;

  return (
    <div className="relative z-0 w-full">
      <div className="relative w-full h-[80vh] min-h-[520px] max-h-[720px] overflow-hidden bg-black">
        <AnimatePresence mode="wait">
          <motion.img
            key={item.detailPath}
            src={item.imageUrl}
            alt={item.title}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4, ease: "easeInOut" }}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        </AnimatePresence>

        {/* Netflix-style overlays: dark bottom fade + left-side dark for legibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black via-black/70 to-transparent" />
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/70 to-transparent" />

        {/* Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`info-${item.detailPath}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-x-0 bottom-0 px-5 pb-8 pt-24 sm:px-10 sm:pb-12"
          >
            <div className="max-w-[92%] sm:max-w-[62%]">
              <p className="flex items-center gap-1.5 text-white text-[11px] font-black uppercase tracking-[0.22em] mb-3">
                <TrendingUp className="h-3.5 w-3.5" strokeWidth={3} />
                <span>{BADGE_LABEL[badge]}</span>
              </p>
              <h1 className="text-white text-3xl sm:text-6xl font-black leading-[0.95] tracking-tight drop-shadow-lg">
                {item.title}
              </h1>

              <p className="mt-3 text-[12px] sm:text-sm text-white/80 flex flex-wrap items-center gap-x-2 gap-y-1 font-bold">
                {year && <span>{year}</span>}
                {year && <span className="text-white/40">·</span>}
                <span>{isTV ? "TV Series" : "Movie"}</span>
                {genres.map((g) => (
                  <span key={g} className="flex items-center gap-2">
                    <span className="text-white/40">·</span>
                    <span>{g}</span>
                  </span>
                ))}
              </p>

              {item.description && (
                <p className="mt-3 text-[13px] sm:text-base text-white/85 leading-relaxed line-clamp-3 sm:line-clamp-4 max-w-xl font-semibold">
                  {item.description}
                </p>
              )}

              <div className="mt-5 flex items-center gap-2.5">
                <button
                  onClick={() => navigate(watchTo(item), { state: { item } })}
                  className="flex items-center gap-2 bg-white text-black font-black px-6 py-2.5 rounded-md"
                >
                  <Play className="h-4 w-4 fill-black text-black" strokeWidth={0} />
                  <span className="text-sm">Play Now</span>
                </button>
                <button
                  onClick={() => navigate(detailTo(item), { state: { item } })}
                  className="flex items-center gap-2 bg-neutral-500/60 backdrop-blur-md text-white font-black px-5 py-2.5 rounded-md border border-white/10"
                >
                  <Plus className="h-4 w-4" strokeWidth={3} />
                  <span className="text-sm">My List</span>
                </button>
              </div>
            </div>

            {rating && (
              <span className="absolute right-4 bottom-8 sm:right-8 sm:bottom-14 flex items-center gap-1.5 bg-black/60 backdrop-blur-md text-white text-xs font-black px-2.5 py-1.5 rounded-lg ring-1 ring-white/15">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="flex flex-col items-center leading-none">
                  <span className="text-sm">{rating}</span>
                  <span className="text-[8px] font-bold text-white/60 tracking-wider mt-0.5">IMDb</span>
                </span>
              </span>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Dots — floating over hero bottom */}
        <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                i === current ? "w-6 bg-white" : "w-1.5 bg-white/30"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default PlexHero;
