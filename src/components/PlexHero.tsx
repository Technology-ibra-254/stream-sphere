import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Info, ChevronLeft, ChevronRight, Clock, Flame, TrendingUp } from "lucide-react";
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

const badgeMeta: Record<HeroBadge, { icon: typeof Clock; className: string }> = {
  Latest: { icon: Clock, className: "bg-emerald-500/90 text-white" },
  Trending: { icon: Flame, className: "bg-primary text-primary-foreground" },
  Popular: { icon: TrendingUp, className: "bg-amber-500/90 text-black" },
};

const PlexHero = ({ items: allItems }: Props) => {
  const [current, setCurrent] = useState(0);
  const [filter, setFilter] = useState<"All" | HeroBadge>("All");
  const navigate = useNavigate();
  const filtered = filter === "All" ? allItems : allItems.filter((i) => i.badge === filter);
  const items = (filtered.length ? filtered : allItems).slice(0, 12);

  useEffect(() => { setCurrent(0); }, [filter]);

  useEffect(() => {
    if (!items.length) return;
    const id = setInterval(() => setCurrent((p) => (p + 1) % items.length), 5000);
    return () => clearInterval(id);
  }, [items.length]);

  if (!allItems.length) {
    // Skeleton hero — matches final layout so the switch is seamless
    return (
      <div className="relative z-0 w-full pt-20 pb-4 isolate overflow-hidden">
        <div className="flex justify-center gap-2 px-4 mb-3">
          {["Latest", "Trending", "Popular"].map((k) => (
            <div key={k} className="h-7 w-20 rounded-full bg-white/5 animate-pulse" />
          ))}
        </div>
        <div className="relative h-[440px] sm:h-[520px] flex items-center justify-center">
          <div className="h-full aspect-[2/3] max-w-[62%] rounded-2xl bg-gradient-to-br from-muted/60 via-secondary to-muted/40 animate-pulse ring-1 ring-white/10" />
        </div>
        <div className="text-center px-5 mt-4 max-w-2xl mx-auto space-y-3">
          <div className="mx-auto h-7 w-2/3 rounded-md bg-white/5 animate-pulse" />
          <div className="mx-auto h-4 w-1/2 rounded-md bg-white/5 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!items.length) return null;

  const slide = items[current];
  const item = slide.item;
  const badge = slide.badge;
  const BadgeIcon = badgeMeta[badge].icon;
  const prev = items[(current - 1 + items.length) % items.length].item;
  const next = items[(current + 1) % items.length].item;
  const isTV = item.type === 2;
  const year = (item.releaseDate || "").slice(0, 4);
  const genres = (item.genre || "").split(",").slice(0, 3).join(" · ");
  const rating = item.imdbRatingValue && Number(item.imdbRatingValue) > 0 ? Number(item.imdbRatingValue).toFixed(1) : null;

  const detailTo = (i: PlexItem) =>
    i.type === 2 ? `/p/tv/${encodeDetail(i.detailPath)}` : `/p/movie/${encodeDetail(i.detailPath)}`;
  const watchTo = (i: PlexItem) =>
    i.type === 2
      ? `/p/watch/tv/${encodeDetail(i.detailPath)}?s=1&e=1`
      : `/p/watch/movie/${encodeDetail(i.detailPath)}`;

  const go = (delta: number) =>
    setCurrent((p) => (p + delta + items.length) % items.length);

  return (
    <div className="relative z-0 w-full pt-20 pb-4 isolate overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={`bg-${item.detailPath}`}
          initial={{ opacity: 0 }} animate={{ opacity: 0.35 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
          className="pointer-events-none absolute inset-0 -z-10"
        >
          {item.imageUrl && (
            <img
              src={item.imageUrl}
              alt=""
              className="h-full w-full object-cover blur-2xl scale-110"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/60 to-background" />
        </motion.div>
      </AnimatePresence>

      {/* Netflix-style category tabs */}
      <div className="relative z-10 flex justify-center gap-2 px-4 mb-3">
        {(["All", "Latest", "Trending", "Popular"] as const).map((k) => {
          const active = filter === k;
          return (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`px-4 h-8 rounded-full text-[11px] font-black uppercase tracking-wider transition-all ${
                active
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                  : "bg-white/5 text-foreground/70 hover:bg-white/10 border border-white/10"
              }`}
            >
              {k}
            </button>
          );
        })}
      </div>

      <div className="relative h-[440px] sm:h-[520px] flex items-center justify-center overflow-hidden">

        <button
          aria-label="Previous"
          onClick={() => go(-1)}
          className="absolute left-0 top-1/2 -translate-y-1/2 w-[18%] h-[70%] z-10 flex items-center justify-start pl-1"
        >
          <div className="relative h-full w-full opacity-55">
            {prev.imageUrl && (
              <img
                src={prev.imageUrl}
                alt=""
                className="absolute inset-y-6 left-0 h-[calc(100%-3rem)] w-full object-cover rounded-xl"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-background/50 rounded-xl" />
          </div>
        </button>

        <AnimatePresence mode="popLayout" initial={false}>
          <motion.button
            key={item.detailPath}
            onClick={() => navigate(detailTo(item), { state: { item } })}
            initial={{ opacity: 0, x: "70%", scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: "-70%", scale: 0.9 }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 h-full aspect-[2/3] max-w-[62%] rounded-2xl overflow-hidden shadow-2xl shadow-black/60 ring-1 ring-white/10"
          >
            {item.imageUrl && (
              <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
            )}
          </motion.button>
        </AnimatePresence>

        <button
          aria-label="Next"
          onClick={() => go(1)}
          className="absolute right-0 top-1/2 -translate-y-1/2 w-[18%] h-[70%] z-10 flex items-center justify-end pr-1"
        >
          <div className="relative h-full w-full opacity-55">
            {next.imageUrl && (
              <img
                src={next.imageUrl}
                alt=""
                className="absolute inset-y-6 right-0 h-[calc(100%-3rem)] w-full object-cover rounded-xl"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-l from-transparent to-background/50 rounded-xl" />
          </div>
        </button>

        <div className="hidden sm:flex absolute inset-x-0 top-1/2 -translate-y-1/2 justify-between px-4 pointer-events-none z-30">
          <button
            onClick={() => go(-1)}
            className="pointer-events-auto w-10 h-10 rounded-full bg-background/70 backdrop-blur-md border border-border flex items-center justify-center text-foreground hover:bg-background"
            aria-label="Previous"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={() => go(1)}
            className="pointer-events-auto w-10 h-10 rounded-full bg-background/70 backdrop-blur-md border border-border flex items-center justify-center text-foreground hover:bg-background"
            aria-label="Next"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="text-center px-5 mt-4 max-w-2xl mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={`info-${item.detailPath}`}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35 }}
          >
            <div className="flex justify-center mb-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider ${badgeMeta[badge].className}`}>
                <BadgeIcon className="h-3 w-3" />
                {badge}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground truncate">{item.title}</h1>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground flex items-center justify-center gap-2 flex-wrap">
              {year && <span className="font-bold text-foreground/90">{year}</span>}
              {year && <span>·</span>}
              <span>{isTV ? "TV Series" : "Movie"}</span>
              {genres && <><span>·</span><span>{genres}</span></>}
              {rating && <><span>·</span><span>⭐ {rating}</span></>}
            </p>

            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                onClick={() => navigate(detailTo(item), { state: { item } })}
                aria-label="Details"
                className="flex flex-col items-center text-xs font-bold text-foreground/80 hover:text-foreground"
              >
                <span className="w-11 h-11 rounded-full border border-border flex items-center justify-center mb-1">
                  <Info className="h-5 w-5" />
                </span>
                Detail
              </button>

              <button
                onClick={() => navigate(watchTo(item), { state: { item } })}
                className="flex items-center gap-2 bg-primary text-primary-foreground font-extrabold uppercase tracking-wide px-8 py-3 rounded-full shadow-lg shadow-primary/30"
              >
                <Play className="h-5 w-5 fill-current" /> Watch Now
              </button>

              <button
                onClick={() => navigate(detailTo(item), { state: { item } })}
                aria-label="More"
                className="flex flex-col items-center text-xs font-bold text-foreground/80 hover:text-foreground"
              >
                <span className="w-11 h-11 rounded-full border border-border flex items-center justify-center mb-1">
                  <Info className="h-5 w-5" />
                </span>
                Info
              </button>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="mt-5 flex justify-center gap-1.5">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                i === current ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/40"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default PlexHero;
