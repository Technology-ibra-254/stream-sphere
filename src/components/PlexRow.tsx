import { useRef, useEffect, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import PlexCard from "./PlexCard";
import { Skeleton } from "@/components/ui/skeleton";
import type { PlexItem } from "@/hooks/use-plexhd";
import { scrollBehavior } from "@/lib/scroll";
import { usePrefetchRowImages } from "@/hooks/use-prefetch-row-images";
import { prefetchImages } from "@/lib/image-prefetch";

interface Props {
  title: string;
  icon?: ReactNode;
  /** Optional small poster/artwork image shown in place of the Lucide icon. */
  iconImage?: string;
  items: PlexItem[] | undefined;
  isLoading?: boolean;
  /** Called when the row is scrolled near its right edge. Enables endless scroll. */
  onLoadMore?: () => void;
  hasMore?: boolean;
  isFetchingMore?: boolean;
}

const PlexRow = ({ title, icon, iconImage, items, isLoading, onLoadMore, hasMore, isFetchingMore }: Props) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  // Warm poster images for this row once it approaches the viewport.
  const sectionRef = usePrefetchRowImages((items ?? []).map((i) => i.imageUrl));

  const scroll = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    const amount = scrollRef.current.clientWidth * 0.75;
    scrollRef.current.scrollBy({ left: dir === "left" ? -amount : amount, behavior: scrollBehavior() });
  };

  useEffect(() => {
    if (!onLoadMore || !sentinelRef.current || !scrollRef.current) return;
    const el = sentinelRef.current;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !isFetchingMore) onLoadMore();
      },
      { root: scrollRef.current, rootMargin: "0px 400px 0px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [onLoadMore, hasMore, isFetchingMore, items?.length]);

  // Eager prefetch: if we only have one small page loaded, pull a couple more
  // upfront so the row has depth even before the user scrolls horizontally.
  useEffect(() => {
    if (!onLoadMore || !hasMore || isFetchingMore) return;
    if ((items?.length ?? 0) > 0 && (items?.length ?? 0) < 24) {
      const t = setTimeout(() => onLoadMore(), 150);
      return () => clearTimeout(t);
    }
  }, [onLoadMore, hasMore, isFetchingMore, items?.length]);

  // While scrolling this row horizontally, prefetch posters that are still
  // off to the right so they are already cached when they slide into view.
  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || !items?.length) return;
    const cardWidth = el.scrollWidth / items.length || 1;
    const lastVisible = Math.ceil((el.scrollLeft + el.clientWidth) / cardWidth);
    prefetchImages(items.slice(lastVisible, lastVisible + 10).map((i) => i.imageUrl), 10);
  };

  if (!isLoading && (!items || items.length === 0)) return null;

  return (
    <section ref={sectionRef as React.RefObject<HTMLElement>} className="relative py-4">
      <h2 className="text-lg sm:text-xl font-bold text-foreground mb-3 px-4 sm:px-6 flex items-center gap-2">
        {iconImage ? (
          <img
            src={iconImage}
            alt=""
            className="h-6 w-6 rounded-md object-cover shadow-sm"
            loading="lazy"
          />
        ) : (
          icon
        )}
        {title}
      </h2>
      <div className="group relative">
        <button
          onClick={() => scroll("left")}
          className="absolute left-0 top-0 bottom-0 z-10 w-10 hidden md:flex items-center justify-center bg-gradient-to-r from-background/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <ChevronLeft className="h-6 w-6 text-foreground" />
        </button>
        <button
          onClick={() => scroll("right")}
          className="absolute right-0 top-0 bottom-0 z-10 w-10 hidden md:flex items-center justify-center bg-gradient-to-l from-background/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <ChevronRight className="h-6 w-6 text-foreground" />
        </button>

        <div ref={scrollRef} onScroll={handleScroll} className="flex gap-3 overflow-x-auto scrollbar-hide px-4 sm:px-6 [scroll-behavior:smooth] [-webkit-overflow-scrolling:touch] [transform:translateZ(0)]">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex-shrink-0 w-[150px] sm:w-[170px]">
                  <Skeleton className="aspect-[2/3] rounded-[3px]" />
                </div>
              ))
            : items?.map((it, idx) => (
                <PlexCard key={`${it.subjectId || it.detailPath}-${idx}`} item={it} />
              ))}

          {onLoadMore && hasMore && (
            <>
              {isFetchingMore &&
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={`sk-${i}`} className="flex-shrink-0 w-[150px] sm:w-[170px]">
                    <Skeleton className="aspect-[2/3] rounded-[3px]" />
                  </div>
                ))}
              <div
                ref={sentinelRef}
                className="flex-shrink-0 w-[150px] sm:w-[170px] flex items-center justify-center"
              >
                {isFetchingMore ? (
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                ) : (
                  <Skeleton className="w-full aspect-[2/3] rounded-[3px]" />
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default PlexRow;
