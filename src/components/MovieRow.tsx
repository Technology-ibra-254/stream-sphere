import { useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import MovieCard from "./MovieCard";
import { type Movie } from "@/lib/tmdb";
import { Skeleton } from "@/components/ui/skeleton";
import { scrollBehavior } from "@/lib/scroll";
import { posterUrl } from "@/lib/tmdb";
import { usePrefetchRowImages } from "@/hooks/use-prefetch-row-images";
import { prefetchImages } from "@/lib/image-prefetch";

interface MovieRowProps {
  title: string;
  icon?: ReactNode;
  movies: Movie[] | undefined;
  isLoading?: boolean;
}

const MovieRow = ({ title, icon, movies, isLoading }: MovieRowProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  // Warm poster images for this row once it approaches the viewport.
  const sectionRef = usePrefetchRowImages((movies ?? []).map((m) => posterUrl(m.poster_path)));

  // Throttled scroll listener
  const scrollRaf = useRef<number | null>(null);
  const handleScroll = () => {
    if (scrollRaf.current !== null) return;
    scrollRaf.current = requestAnimationFrame(() => {
      scrollRaf.current = null;
      const el = scrollRef.current;
      if (!el || !movies?.length) return;
      const cardWidth = el.scrollWidth / movies.length || 1;
      const lastVisible = Math.ceil((el.scrollLeft + el.clientWidth) / cardWidth);
      prefetchImages(movies.slice(lastVisible, lastVisible + 10).map((m) => posterUrl(m.poster_path)), 10);
    });
  };

  const scroll = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    const amount = scrollRef.current.clientWidth * 0.75;
    scrollRef.current.scrollBy({ left: dir === "left" ? -amount : amount, behavior: scrollBehavior() });
  };

  return (
    <section ref={sectionRef as React.RefObject<HTMLElement>} className="home-shelf section-reveal-enter relative py-4">
      <h2 className="text-reveal-wipe text-lg sm:text-xl font-bold text-foreground mb-3 px-4 sm:px-6 flex items-center gap-2">
        {icon}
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

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex gap-3 overflow-x-auto scrollbar-hide px-4 sm:px-6"
        >
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex-shrink-0 w-[150px] sm:w-[170px]">
                  <Skeleton className="aspect-[2/3] rounded-[3px]" />
                </div>
              ))
            : movies?.map((movie) => <MovieCard key={movie.id} movie={movie} />)}
        </div>
      </div>
    </section>
  );
};

export default MovieRow;
