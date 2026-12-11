import { useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Star } from "lucide-react";
import { motion } from "framer-motion";
import { encodeDetail, type PlexItem } from "@/hooks/use-plexhd";
import { useNetworkLogo } from "@/hooks/use-network-logo";
import { useTmdbPoster } from "@/hooks/use-tmdb-poster";
import { useTmdbMeta } from "@/hooks/use-tmdb-meta";
import { useAuth } from "@/contexts/AuthContext";


// Shared singleton intersection observer to avoid creating hundreds of instances in memory
const cardListeners = new WeakMap<Element, () => void>();
let sharedCardObserver: IntersectionObserver | null = null;

function getSharedCardObserver() {
  if (!sharedCardObserver && typeof IntersectionObserver !== "undefined") {
    sharedCardObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const cb = cardListeners.get(entry.target);
            if (cb) {
              cb();
              cardListeners.delete(entry.target);
              sharedCardObserver?.unobserve(entry.target);
            }
          }
        }
      },
      { rootMargin: "350px" },
    );
  }
  return sharedCardObserver;
}

interface Props {
  item: PlexItem;
  /** Show enriched TMDB metadata (rating, year, runtime, genres) under the card. */
  showMeta?: boolean;
  /** Match the clean, poster-first treatment used in homepage shelves. */
  shelfStyle?: boolean;
  rank?: number;
  posterBadge?: string;
  posterAction?: string;
  posterBadgeOverride?: boolean;
}

const PlexCard = ({
  item,
  showMeta = false,
  shelfStyle = false,
  rank,
  posterBadge,
  posterAction,
  posterBadgeOverride = false,
}: Props) => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const cardRef = useRef<HTMLDivElement>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);
  const [visiblePoster, setVisiblePoster] = useState(item.imageUrl || "");
  const isTV = item.type === 2;
  const year = (item.releaseDate || "").slice(0, 4);
  const to = isTV ? `/p/tv/${encodeDetail(item.detailPath)}` : `/p/movie/${encodeDetail(item.detailPath)}`;
  const plexRating = item.imdbRatingValue && Number(item.imdbRatingValue) > 0 ? Number(item.imdbRatingValue).toFixed(1) : null;
  const { logoUrl, fallback: network } = useNetworkLogo(!shelfStyle && nearViewport ? item.title : undefined, isTV);
  const poster = useTmdbPoster(nearViewport ? item.title : undefined, isTV, year, item.imageUrl);
  const meta = useTmdbMeta(showMeta && nearViewport ? item.title : undefined, isTV, year);
  const rating = meta?.rating ?? plexRating;
  const displayYear = meta?.year || year;
  const inferredBadge = item.tags?.find((tag) => /^(recently added|new episode)$/i.test(tag.trim()));
  const badge = posterBadgeOverride ? posterBadge : inferredBadge || posterBadge;
  const action = posterAction || (inferredBadge?.toLowerCase() === "new episode" ? "Watch Now" : undefined);
  const hasRank = rank !== undefined;
  const cardWidth = shelfStyle
    ? hasRank
      ? "w-[calc((100vw-72px)/3)] sm:w-[190px]"
      : "w-[calc((100vw-52px)/3)] sm:w-[200px]"
    : "w-[154px] sm:w-[184px] xl:w-[200px]";
  const openMovie = () => {
    if (authLoading) return;
    if (!user) {
      navigate("/profile?view=signin");
      return;
    }
    navigate(to, { state: { item } });
  };

  useEffect(() => {
    if (!poster || poster === visiblePoster) return;
    const image = new Image();
    let active = true;
    image.onload = () => {
      if (active) setVisiblePoster(poster);
    };
    image.src = poster;
    return () => {
      active = false;
      image.onload = null;
    };
  }, [poster, visiblePoster]);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const observer = getSharedCardObserver();
    if (!observer) {
      setNearViewport(true);
      return;
    }

    cardListeners.set(card, () => setNearViewport(true));
    observer.observe(card);
    return () => {
      cardListeners.delete(card);
      observer.unobserve(card);
    };
  }, []);



  return (
    <>
      <div
        ref={cardRef}
        onClick={openMovie}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openMovie();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={`Open ${item.title}`}
        className={`keep-dark card-cinematic-lift group relative flex-shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background ${cardWidth} [.grid_&]:w-full`}
      >
        {hasRank && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-7 bottom-1 z-0 select-none text-[clamp(72px,23vw,128px)] font-black leading-[0.78] text-transparent"
            style={{
              WebkitTextStroke: "2px rgba(255,255,255,0.58)",
              fontFamily: "Arial Black, Inter, sans-serif",
            }}
          >
            {rank}
          </span>
        )}
        <div
          className={`relative z-10 aspect-[2/3] w-full overflow-hidden ${
            shelfStyle
              ? "rounded-[5px] bg-black shadow-lg shadow-black/30"
              : "rounded-lg bg-secondary shadow-md ring-1 ring-black/5 transition-shadow duration-300 group-hover:shadow-xl group-hover:shadow-black/25 group-hover:ring-primary/35"
          }`}
        >

          {/* Shimmer skeleton shown until poster paints */}
          {(!visiblePoster || !imgLoaded) && (
            <div className="shimmer absolute inset-0 z-0" />
          )}
          {visiblePoster ? (
            <img
              src={visiblePoster}
              alt={item.title}
              loading="lazy"
              decoding="async"
              onLoad={() => setImgLoaded(true)}
              onError={(e) => {
                setImgLoaded(true);
                if (item.imageUrl && visiblePoster !== item.imageUrl) setVisiblePoster(item.imageUrl);
              }}
              className={`absolute inset-0 z-0 h-full w-full object-cover transition-all duration-500 group-hover:scale-105 ${imgLoaded ? "opacity-100" : "opacity-0"}`}
            />
          ) : (

            <div className="absolute inset-0 z-[1] flex items-center justify-center text-xs font-bold text-muted-foreground px-2 text-center">
              {item.title}
            </div>
          )}

          {!shelfStyle && rating && (
            <div className="absolute top-2 left-2 z-20 flex items-center gap-1 rounded-full bg-black/80 px-2 py-0.5 text-[10px] font-extrabold text-white shadow">
              <Star className="h-2.5 w-2.5 text-primary fill-primary" />
              {rating}
            </div>
          )}

          {/* Original network / studio logo */}
          {!shelfStyle && logoUrl ? (
            <span className="absolute top-2 right-2 z-30 flex h-8 w-8 items-center justify-center p-1">
              <img src={logoUrl} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
            </span>
          ) : !shelfStyle && network ? (
            <span
              className={`keep-dark absolute top-2 right-2 z-30 flex h-8 min-w-8 items-center justify-center rounded-md px-2 ${network.bg} ring-1 ring-white/20 text-[11px] ${network.font}`}
              style={{ color: network.color }}
              aria-label={network.name}
              title={network.name}
            >
              {network.mark}
            </span>
          ) : null}
          {shelfStyle && badge && (
            <div className="absolute inset-x-3 bottom-2 z-20 flex flex-col overflow-hidden rounded-[2px] shadow-lg">
              <span className="bg-primary px-2 py-1 text-center text-[11px] font-extrabold leading-tight text-white sm:text-xs">
                {badge}
              </span>
              {action && (
                <span className="bg-white px-2 py-0.5 text-center text-[10px] font-bold leading-tight text-black">
                  {action}
                </span>
              )}
            </div>
          )}
        </div>

        <div className={`${shelfStyle ? "mt-1" : "mt-2"} space-y-0.5`}>
          <p className={`line-clamp-1 font-extrabold text-foreground ${shelfStyle ? "text-[13px]" : "text-sm"}`}>
            {item.title}
          </p>
          {!shelfStyle && displayYear && (
            <p className="text-[11px] font-bold text-muted-foreground">
              {displayYear}{isTV ? " • Series" : ""}
            </p>
          )}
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

      </div>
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
