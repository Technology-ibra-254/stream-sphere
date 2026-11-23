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

  // Throttled scroll listener to prevent continuous layout reflow during horizontal swipe
  const scrollRaf = useRef<number | null>(null);
  const handleScroll = () => {
    if (scrollRaf.current !== null) return;
    scrollRaf.current = requestAnimationFrame(() => {
      scrollRaf.current = null;
      const el = scrollRef.current;
      if (!el || !items?.length) return;
      const cardWidth = el.scrollWidth / items.length || 1;
      const lastVisible = Math.ceil((el.scrollLeft + el.clientWidth) / cardWidth);
      prefetchImages(items.slice(lastVisible, lastVisible + 10).map((i) => i.imageUrl), 10);
    });
  };

  if (!isLoading && (!items || items.length === 0)) return null;

  return (
    <section ref={sectionRef as React.RefObject<HTMLElement>} className="home-shelf section-reveal-enter relative py-5 sm:py-6">
      <div className="mx-auto mb-3 flex max-w-[1600px] items-center gap-3 px-4 sm:px-7">
        {iconImage ? (
          <img
            src={iconImage}
            alt=""
            className="h-9 w-9 rounded-lg object-cover ring-1 ring-border shadow-sm"
            loading="lazy"
          />
        ) : (
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
            {icon}
          </span>
        )}
        <h2 className="text-reveal-wipe text-lg font-black tracking-tight text-foreground sm:text-[22px]">
          {title}
        </h2>
        <span className="ml-auto hidden h-px flex-1 bg-gradient-to-r from-border/80 to-transparent sm:block" />
      </div>
      <div className="group relative mx-auto max-w-[1600px]">
        <button
          onClick={() => scroll("left")}
          aria-label={`Scroll ${title} left`}
          className="pointer-events-none absolute left-0 top-0 bottom-0 z-10 hidden w-16 items-center justify-center bg-gradient-to-r from-background via-background/80 to-transparent text-foreground opacity-0 transition-opacity duration-200 hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 focus-visible:outline-none md:flex md:group-hover:pointer-events-auto md:group-hover:opacity-100"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background/90 shadow-lg backdrop-blur">
            <ChevronLeft className="h-5 w-5" />
          </span>
        </button>
        <button
          onClick={() => scroll("right")}
          aria-label={`Scroll ${title} right`}
          className="pointer-events-none absolute right-0 top-0 bottom-0 z-10 hidden w-16 items-center justify-center bg-gradient-to-l from-background via-background/80 to-transparent text-foreground opacity-0 transition-opacity duration-200 hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 focus-visible:outline-none md:flex md:group-hover:pointer-events-auto md:group-hover:opacity-100"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background/90 shadow-lg backdrop-blur">
            <ChevronRight className="h-5 w-5" />
          </span>
        </button>

        <div ref={scrollRef} onScroll={handleScroll} className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2 sm:gap-4 sm:px-7 [scroll-behavior:smooth] [-webkit-overflow-scrolling:touch] [transform:translateZ(0)]">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="w-[154px] flex-shrink-0 sm:w-[184px] xl:w-[200px]">
                  <Skeleton className="aspect-[2/3] rounded-lg" />
                </div>
              ))
            : items?.map((it, idx) => (
                <PlexCard key={`${it.subjectId || it.detailPath}-${idx}`} item={it} />
              ))}

          {onLoadMore && hasMore && (
            <>
              {isFetchingMore &&
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={`sk-${i}`} className="w-[154px] flex-shrink-0 sm:w-[184px] xl:w-[200px]">
                    <Skeleton className="aspect-[2/3] rounded-lg" />
                  </div>
                ))}
              <div
                ref={sentinelRef}
                className="flex w-[154px] flex-shrink-0 items-center justify-center sm:w-[184px] xl:w-[200px]"
              >
                {isFetchingMore ? (
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                ) : (
                  <Skeleton className="aspect-[2/3] w-full rounded-lg" />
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
