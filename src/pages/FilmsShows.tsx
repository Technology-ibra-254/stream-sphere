import { useEffect, useMemo, useRef } from "react";
import { Loader2 } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import PlexCard from "@/components/PlexCard";
import { Skeleton } from "@/components/ui/skeleton";
import { usePlexByGenreInfinite } from "@/hooks/use-plexhd";
import { interleaveFilmsAndShows } from "@/lib/spotlight-content";
import { isSafeForHomepage } from "@/lib/homepage-content";

const FilmsShows = () => {
  const movies = usePlexByGenreInfinite(1, "__all__");
  const series = usePlexByGenreInfinite(2, "__all__");
  const sentinelRef = useRef<HTMLDivElement>(null);
  const { hasNextPage: hasMoreMovies, isFetchingNextPage: fetchingMoreMovies, fetchNextPage: fetchMoreMovies } = movies;
  const { hasNextPage: hasMoreSeries, isFetchingNextPage: fetchingMoreSeries, fetchNextPage: fetchMoreSeries } = series;

  const items = useMemo(() => {
    const filmItems = movies.data?.items ?? [];
    const seriesItems = series.data?.items ?? [];
    return interleaveFilmsAndShows(filmItems, seriesItems).filter(isSafeForHomepage);
  }, [movies.data?.items, series.data?.items]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        if (hasMoreMovies && !fetchingMoreMovies) void fetchMoreMovies();
        if (hasMoreSeries && !fetchingMoreSeries) void fetchMoreSeries();
      },
      { rootMargin: "600px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    hasMoreMovies,
    fetchingMoreMovies,
    fetchMoreMovies,
    hasMoreSeries,
    fetchingMoreSeries,
    fetchMoreSeries,
  ]);

  const isLoading = movies.isLoading || series.isLoading;
  const hasError = movies.isError && series.isError;
  const isFetchingMore = movies.isFetchingNextPage || series.isFetchingNextPage;

  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="sticky top-0 z-30 border-b border-border bg-background px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">Films &amp; Shows</h1>
          <p className="mt-1 text-sm text-muted-foreground">Movies and series, all in one place.</p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
        {!hasError && items.length > 0 && (
          <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-4 md:grid-cols-5 lg:grid-cols-6">
            {items.map((item) => (
              <div key={`${item.type}:${item.detailPath}`} className="min-w-0">
                <PlexCard
                  item={item}
                  shelfStyle
                  posterBadge={item.type === 2 ? "SERIES" : "FILM"}
                  posterAction="Watch Now"
                  posterBadgeOverride
                />
              </div>
            ))}
          </div>
        )}

        {isLoading && (
          <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-4 md:grid-cols-5 lg:grid-cols-6">
            {Array.from({ length: 18 }, (_, index) => (
              <Skeleton key={index} className="aspect-[2/3] rounded-[5px]" />
            ))}
          </div>
        )}

        {hasError && (
          <div role="alert" className="py-16 text-center">
            <p className="font-semibold text-foreground">Films and shows couldn&apos;t load.</p>
            <p className="mt-1 text-sm text-muted-foreground">Check your connection and try again.</p>
          </div>
        )}

        {!isLoading && !hasError && items.length === 0 && (
          <p className="py-16 text-center text-sm font-semibold text-muted-foreground">
            No films or shows are available right now.
          </p>
        )}

        {!hasError && (
          <>
            <div ref={sentinelRef} className="h-4 w-full" />
            {isFetchingMore && (
              <div role="status" className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            )}
            {(movies.isError || series.isError) && items.length > 0 && (
              <p role="status" className="py-4 text-center text-sm text-muted-foreground">
                Some additional titles could not be loaded.
              </p>
            )}
          </>
        )}
      </main>
      <BottomNav />
    </div>
  );
};

export default FilmsShows;
