import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Check, Plus, Star, TrendingUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { encodeDetail, detailPathToId, usePlexDetails, type PlexItem } from "@/hooks/use-plexhd";
import { useWatchlist } from "@/hooks/use-watchlist";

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
  const { toggle, isInWatchlist } = useWatchlist();

  const items = allItems.slice(0, 10);

  useEffect(() => {
    if (!items.length) return;
    const id = setInterval(() => setCurrent((p) => (p + 1) % items.length), 6000);
    return () => clearInterval(id);
  }, [items.length]);

  const slide = items[current];
  const item = slide?.item;

  // Series (and some movies) come back from the listing endpoints without a
  // synopsis/genre — fetch the full record for the visible slide so TV shows
  // get real descriptions instead of a blank block.
  const needsDetails = !!item && (!item.description || !item.genre);
  const detailsQ = usePlexDetails(needsDetails ? item?.subjectId : undefined);
  const subject = detailsQ.data?.subject;

  // Preload the next slide's artwork so the crossfade never shows a gap.
  useEffect(() => {
    const next = items[(current + 1) % (items.length || 1)];
    if (next?.item?.imageUrl) {
      const img = new Image();
      img.src = next.item.imageUrl;
    }
  }, [current, items]);

  if (!allItems.length) {
    return (
      <div className="relative z-0 w-full px-4 pt-[104px]">
        <div className="w-full aspect-[3/4] sm:aspect-[16/9] max-h-[72vh] rounded-2xl overflow-hidden bg-black">
          <div className="shimmer absolute inset-0" />
        </div>
      </div>
    );
  }

  if (!items.length || !item) return null;

  const badge = slide.badge;
  const isTV = item.type === 2;
  const year = (item.releaseDate || subject?.releaseDate || "").slice(0, 4);
  const description = item.description || subject?.description || "";
  const genres = (item.genre || subject?.genre || "")
    .split(",")
    .map((g) => g.trim())
    .filter(Boolean)
    .slice(0, 3);
  const rawRating = item.imdbRatingValue || subject?.imdbRatingValue;
  const rating = rawRating && Number(rawRating) > 0 ? Number(rawRating).toFixed(1) : null;

  const watchTo = (i: PlexItem) =>
    i.type === 2
      ? `/p/watch/tv/${encodeDetail(i.detailPath)}?s=1&e=1`
      : `/p/watch/movie/${encodeDetail(i.detailPath)}`;

  return (
    <div className="relative z-0 w-full px-4 pt-[104px]">
      <div className="keep-dark relative w-full aspect-[3/4] sm:aspect-[16/9] max-h-[72vh] overflow-hidden rounded-2xl border border-white/10 bg-black">
        {items.map((s, i) => (
          <motion.img
            key={s.item.detailPath}
            src={s.item.imageUrl}
            alt={s.item.title}
            aria-hidden={i !== current}
            initial={false}
            animate={{ opacity: i === current ? 1 : 0 }}
            transition={{ opacity: { duration: 1.2, ease: "linear" } }}
            className="absolute inset-0 h-full w-full object-cover object-center"
            style={{ zIndex: i === current ? 1 : 0 }}
          />
        ))}

        {/* Dark bottom gradient for content legibility */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-[85%]"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.75) 35%, rgba(0,0,0,0.45) 60%, rgba(0,0,0,0) 100%)" }}
        />

        {/* Solid dark overlay over the very bottom for the action buttons */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-[38%]"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.55) 60%, rgba(0,0,0,0) 100%)" }}
        />

        {/* Content */}
        <div className="absolute inset-x-0 bottom-0 z-[3] px-4 pb-5">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={`info-${item.detailPath}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: "easeInOut" }}
            >
              <h1 className="text-white text-center text-4xl sm:text-6xl font-black leading-[0.95] tracking-tight">
                {item.title}
              </h1>

              <p className="mt-3 text-center text-[15px] text-white font-semibold">
                {(genres.length ? genres : [isTV ? "Series" : "Film"]).map((g, i) => (
                  <span key={g}>
                    {i > 0 && <span className="mx-2 text-white/60">•</span>}
                    {g}
                  </span>
                ))}
              </p>

              <div className="mt-5 flex items-center gap-3">
                <button
                  onClick={() => navigate(watchTo(item), { state: { item } })}
                  className="hero-action flex-1 flex items-center justify-center gap-2 bg-white text-black font-bold h-12 rounded-[3px]"
                >
                  <Play className="h-5 w-5 fill-black text-black" strokeWidth={0} />
                  <span className="text-[17px]">Play</span>
                </button>
                <button
                  onClick={() =>
                    toggle({
                      id: detailPathToId(item.detailPath),
                      type: isTV ? "tv" : "movie",
                      title: item.title,
                      poster_path: item.imageUrl ?? null,
                      backdrop_path: item.imageUrl ?? null,
                      plexDetailPath: item.detailPath,
                    })
                  }
                  className="hero-action flex-1 flex items-center justify-center gap-2 bg-neutral-700 text-white font-bold h-12 rounded-[3px] active:bg-neutral-600"
                >
                  {isInWatchlist(detailPathToId(item.detailPath), isTV ? "tv" : "movie") ? (
                    <Check className="h-5 w-5" strokeWidth={3} />
                  ) : (
                    <Plus className="h-5 w-5" strokeWidth={3} />
                  )}
                  <span className="text-[17px]">My List</span>
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};


export default PlexHero;
