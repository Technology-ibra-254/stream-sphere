import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Check, Plus, Star } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { encodeDetail, detailPathToId, usePlexDetails, type PlexItem } from "@/hooks/use-plexhd";
import { useWatchlist } from "@/hooks/use-watchlist";
import { useLanguage } from "@/contexts/LanguageContext";
import type { TranslationKey } from "@/lib/i18n";
import { getNetworkBadge } from "@/lib/network-badge";
import { getDominantColor } from "@/lib/dominant-color";

export type HeroBadge = "Latest" | "Trending" | "Popular";
export interface HeroSlide {
  item: PlexItem;
  badge: HeroBadge;
}

interface Props {
  items: HeroSlide[];
}

const BADGE_KEY: Record<HeroBadge, TranslationKey> = {
  Latest: "hero.newRelease",
  Trending: "hero.trendingNow",
  Popular: "hero.popularNow",
};

const PlexHero = ({ items: allItems }: Props) => {
  const [current, setCurrent] = useState(0);
  const navigate = useNavigate();
  const { toggle, isInWatchlist } = useWatchlist();
  const { t } = useLanguage();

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

  // Publish the active poster's dominant colour so the page background can
  // glow to match it. Falls back to the previous colour when an image is
  // CORS-tainted and can't be sampled.
  useEffect(() => {
    if (!item?.imageUrl) return;
    let cancelled = false;
    getDominantColor(item.imageUrl).then((rgb) => {
      if (!cancelled && rgb) {
        document.documentElement.style.setProperty("--hero-ambient", rgb);
      }
    });
    return () => { cancelled = true; };
  }, [item?.imageUrl]);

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
      <div className="relative z-0 w-full px-4 pt-[132px] sm:pt-[112px]">
        <div className="w-full aspect-[3/4] sm:aspect-[16/9] max-h-[72vh] rounded-2xl overflow-hidden bg-black">
          <div className="shimmer absolute inset-0" />
        </div>
      </div>
    );
  }

  if (!items.length || !item) return null;

  const slideBadge = slide.badge;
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
  const networkBadge = getNetworkBadge(item.title);

  const watchTo = (i: PlexItem) =>
    i.type === 2
      ? `/p/watch/tv/${encodeDetail(i.detailPath)}?s=1&e=1`
      : `/p/watch/movie/${encodeDetail(i.detailPath)}`;

  return (
    <div className="relative z-0 w-full px-4 pt-[132px] sm:pt-[112px]">
      <div className="keep-dark relative w-full aspect-[3/4] sm:aspect-[16/9] max-h-[72vh] overflow-hidden rounded-[22px] border border-white/10 bg-black">

        {items.map((s, i) => (
          <motion.img
            key={s.item.detailPath}
            src={s.item.imageUrl}
            alt={s.item.title}
            aria-hidden={i !== current}
            initial={false}
            animate={{ opacity: i === current ? 1 : 0 }}
            transition={{ opacity: { duration: 1.4, ease: "easeInOut" } }}
            className="absolute inset-0 h-full w-full object-cover object-center"
            style={{ zIndex: i === current ? 1 : 0 }}
          />
        ))}

        {/* Dark bottom gradient for content legibility */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-[70%]"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.75) 35%, rgba(0,0,0,0.35) 65%, rgba(0,0,0,0) 100%)" }}
        />

        {/* Content */}
        <div className="absolute inset-x-0 bottom-0 z-[3] px-4 pb-5">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={`info-${item.detailPath}`}
              initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Trending / New Release / Popular tag */}
              <div className="mb-2 flex items-center justify-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-[3px] bg-black/80 px-2.5 py-1">
                  <span className="h-3.5 w-1 rounded-[2px] bg-primary" />
                  <span className="text-[11px] font-black uppercase tracking-[0.18em] text-white">
                    {t(BADGE_KEY[slideBadge])}
                  </span>
                </span>
              </div>

              <motion.h1
                initial={{ y: 10, letterSpacing: "0.02em" }}
                animate={{ y: 0, letterSpacing: "-0.02em" }}
                transition={{ duration: 0.55, delay: 0.08, ease: "easeOut" }}
                className="text-center text-2xl sm:text-3xl font-black text-white leading-tight"
              >
                {item.title}
              </motion.h1>

              {/* Year • rating • network */}
              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[13px] font-semibold text-white">
                {year && <span>{year}</span>}
                {rating && (
                  <span className="flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-primary text-primary" />
                    {rating}
                  </span>
                )}
                {networkBadge && (
                  <span
                    className="rounded-[3px] px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide"
                    style={{ color: networkBadge.color, backgroundColor: networkBadge.bg }}
                  >
                    {networkBadge.mark}
                  </span>
                )}
              </div>

              <p className="mt-2 text-center text-[15px] text-white font-semibold">
                {(genres.length ? genres : [isTV ? t("hero.series") : t("hero.film")]).map((g, i) => (
                  <span key={g}>
                    {i > 0 && <span className="mx-2 text-white/60">•</span>}
                    {g}
                  </span>
                ))}
              </p>

              <div className="mt-4 flex items-center gap-3">
                <button
                  onClick={() => navigate(watchTo(item), { state: { item } })}
                  className="hero-action flex-1 flex items-center justify-center gap-2 bg-white text-black font-bold h-[52px] rounded-[8px]"
                >
                  <Play className="h-6 w-6 fill-black text-black" strokeWidth={0} />
                  <span className="text-[19px]">{t("hero.play")}</span>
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
                  className="hero-action flex-1 flex items-center justify-center gap-2 bg-neutral-700 text-white font-bold h-[52px] rounded-[8px] active:bg-neutral-600"
                >
                  {isInWatchlist(detailPathToId(item.detailPath), isTV ? "tv" : "movie") ? (
                    <Check className="h-6 w-6" strokeWidth={3} />
                  ) : (
                    <Plus className="h-6 w-6" strokeWidth={3} />
                  )}
                  <span className="text-[19px]">{t("hero.myList")}</span>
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
