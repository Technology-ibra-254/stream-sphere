import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Plus, Star } from "lucide-react";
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

const PlexHero = ({ items: allItems }: Props) => {
  const [current, setCurrent] = useState(0);
  const [filter, setFilter] = useState<"All" | HeroBadge>("All");
  const navigate = useNavigate();

  const filtered = filter === "All" ? allItems : allItems.filter((i) => i.badge === filter);
  const items = (filtered.length ? filtered : allItems).slice(0, 12);

  useEffect(() => { setCurrent(0); }, [filter]);

  useEffect(() => {
    if (!items.length) return;
    const id = setInterval(() => setCurrent((p) => (p + 1) % items.length), 6000);
    return () => clearInterval(id);
  }, [items.length]);

  const TABS = ["All", "Latest", "Trending", "Popular"] as const;

  const Tabs = (
    <div className="relative z-10 flex items-center justify-start gap-6 px-5 pt-3 pb-4 overflow-x-auto scrollbar-hide">
      {TABS.map((k) => {
        const active = filter === k;
        return (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className="relative flex-shrink-0 pb-1.5 focus:outline-none"
          >
            <span
              className={`text-[15px] tracking-tight transition-colors ${
                active ? "text-foreground font-extrabold" : "text-muted-foreground font-bold"
              }`}
            >
              {k}
            </span>
            {active && (
              <motion.span
                layoutId="hero-tab-underline"
                className="absolute left-0 right-0 -bottom-0.5 h-[3px] rounded-full bg-primary"
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );

  if (!allItems.length) {
    return (
      <div className="relative z-0 w-full pt-16">
        {Tabs}
        <div className="px-4">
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
    <div className="relative z-0 w-full pt-16">
      {Tabs}

      <div className="px-4">
        <div className="relative w-full aspect-[16/11] sm:aspect-[16/9] rounded-2xl overflow-hidden ring-1 ring-white/10 shadow-2xl shadow-black/50 bg-black">
          <AnimatePresence mode="wait">
            <motion.img
              key={item.detailPath}
              src={item.imageUrl}
              alt={item.title}
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.4, ease: "easeInOut" }}
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
          </AnimatePresence>

          {/* Left-to-right dark gradient for text legibility */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

          {/* Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`info-${item.detailPath}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.4 }}
              className="absolute inset-0 flex flex-col justify-between p-5 sm:p-7"
            >
              <div className="max-w-[62%] sm:max-w-[55%]">
                <p className="text-primary text-[11px] font-black uppercase tracking-[0.18em] mb-3">
                  {badge}
                </p>
                <h1 className="text-white text-3xl sm:text-5xl font-black leading-[0.95] tracking-tight drop-shadow-lg">
                  {item.title}
                </h1>

                <p className="mt-3 text-[12px] sm:text-sm text-white/70 flex flex-wrap items-center gap-x-2 gap-y-1 font-bold">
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
                  <p className="hidden sm:block mt-3 text-sm text-white/80 leading-relaxed line-clamp-3 max-w-md font-medium">
                    {item.description}
                  </p>
                )}
                {item.description && (
                  <p className="sm:hidden mt-3 text-[13px] text-white/80 leading-snug line-clamp-3 font-medium">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="flex items-end justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => navigate(watchTo(item), { state: { item } })}
                    className="flex items-center gap-2 bg-primary text-primary-foreground font-extrabold px-6 py-2.5 rounded-md hover:opacity-90 transition-opacity shadow-lg shadow-black/30"
                  >
                    <svg width="0" height="0" className="absolute">
                      <defs>
                        <linearGradient id="iblix-play-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="hsl(0 85% 55%)" />
                          <stop offset="45%" stopColor="hsl(20 95% 55%)" />
                          <stop offset="100%" stopColor="hsl(45 100% 55%)" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <Play className="h-4 w-4" fill="url(#iblix-play-gradient)" strokeWidth={0} />
                    <span className="text-sm">Play</span>
                  </button>
                  <button
                    onClick={() => navigate(detailTo(item), { state: { item } })}
                    className="flex items-center gap-2 bg-white/15 backdrop-blur-md text-white font-extrabold px-5 py-2.5 rounded-md border border-white/20 hover:bg-white/25 transition-colors"
                  >
                    <Plus className="h-4 w-4" strokeWidth={3} />
                    <span className="text-sm">My List</span>
                  </button>
                </div>

                {rating && (
                  <span className="flex items-center gap-1.5 bg-black/70 backdrop-blur-md text-white text-xs font-black px-2.5 py-1.5 rounded-md ring-1 ring-white/10">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {rating}
                  </span>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Dots */}
        <div className="mt-3 flex justify-center gap-1.5">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                i === current ? "w-6 bg-primary" : "w-1.5 bg-white/25"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default PlexHero;
