import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import PlexCard from "@/components/PlexCard";
import PlexRow from "@/components/PlexRow";
import { Skeleton } from "@/components/ui/skeleton";
import {
  usePlexByGenre,
  usePlexByGenreInfinite,
  usePlexRanking,
  usePlexTrending,
  usePlexProviderInfinite,
} from "@/hooks/use-plexhd";
import { getProvider } from "@/lib/providers";
import { dedupePages } from "@/lib/plex-paging";

const GENRES: { label: string; value: string }[] = [
  { label: "All", value: "" },
  { label: "Action", value: "Action" },
  { label: "Comedy", value: "Comedy" },
  { label: "Drama", value: "Drama" },
  { label: "Horror", value: "Horror" },
  { label: "Romance", value: "Romance" },
  { label: "Sci-Fi", value: "Sci-Fi" },
  { label: "Animation", value: "Animation" },
  { label: "Thriller", value: "Thriller" },
  { label: "Mystery", value: "Mystery" },
  { label: "Adventure", value: "Adventure" },
];

/** One lazy horizontal lane of a single genre, in the classic streaming layout. */
const GenreLane = ({ type, genre }: { type: 1 | 2; genre: string }) => {
  const q = usePlexByGenre(type, genre);
  const items = q.data ?? [];
  if (!q.isLoading && items.length === 0) return null;
  return (
    <PlexRow
      title={`${genre} ${type === 2 ? "Series" : "Movies"}`}
      items={items}
      isLoading={q.isLoading}
    />
  );
};

const Browse = () => {
  const [searchParams] = useSearchParams();
  const sort = searchParams.get("sort"); // "trending" | "popular" | null
  const typeParam = searchParams.get("type");
  const genreParam = searchParams.get("genre") || "";
  const providerId = searchParams.get("provider");
  const provider = getProvider(providerId);
  const type: 1 | 2 = typeParam === "tv" ? 2 : 1;
  const [selectedGenre, setSelectedGenre] = useState(genreParam);
  const [pickerOpen, setPickerOpen] = useState(false);
  const isTrending = sort === "trending";
  const showGenre = !!selectedGenre;

  // Keep the chip selection in sync when arriving from the Categories picker.
  useEffect(() => setSelectedGenre(genreParam), [genreParam]);

  const ranked = usePlexRanking(type === 2 ? "tv" : "movie", !provider && !isTrending && !showGenre);
  const trending = usePlexTrending(!provider && (isTrending || !showGenre));
  const providerQ = usePlexProviderInfinite(provider?.titles, provider?.id ?? "none");
  // Endless scroll feed — genre filter, or the whole type when no genre is set.
  const feed = usePlexByGenreInfinite(type, selectedGenre || "__all__", !provider && !isTrending);

  // Both feeds are already flattened + deduped inside the query cache.
  const feedItems = feed.data?.items ?? dedupePages(feed.data?.pages);

  const rankedItems = ranked.data ?? [];
  const providerItems = providerQ.data?.items ?? dedupePages(providerQ.data?.pages);

  const items = provider
    ? providerItems
    : isTrending
      ? trending.data
      : !showGenre && rankedItems.length > 0
        ? [...rankedItems, ...feedItems.filter((f) => !rankedItems.some((r) => r.detailPath === f.detailPath))]
        : feedItems;
  const isLoading = provider
    ? providerQ.isLoading
    : isTrending
      ? trending.isLoading
      : showGenre
        ? feed.isLoading
        : feed.isLoading && rankedItems.length === 0;

  // Infinite scroll sentinel — only active for the paged feed.
  const sentinelRef = useRef<HTMLDivElement>(null);
  const canPage = !isTrending;
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !canPage) return;
    const io = new IntersectionObserver(
      (entries) => {
        const pagedQuery = provider ? providerQ : feed;
        if (entries[0]?.isIntersecting && pagedQuery.hasNextPage && !pagedQuery.isFetchingNextPage) {
          void pagedQuery.fetchNextPage();
        }
      },
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [canPage, provider, providerQ.hasNextPage, providerQ.isFetchingNextPage, providerQ.fetchNextPage, feed.hasNextPage, feed.isFetchingNextPage, feed.fetchNextPage]);

  const kindLabel = type === 2 ? "TV Series" : "Movies";
  const heading = provider
    ? `${provider.name} Movies & Series`
    : isTrending
      ? "Trending Now"
      : sort === "popular"
        ? `Popular ${kindLabel}`
        : kindLabel;

  // Lane layout is the default landing view (no genre, no provider, no sort).
  const laneView = !provider && !isTrending && !showGenre;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="pt-8 pb-24 max-w-[1600px] mx-auto">
        {/* Title + genre picker, in the familiar streaming header style */}
        <div className="mb-6 flex flex-wrap items-center gap-3 px-4 sm:px-6">
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl font-black tracking-tight text-foreground sm:text-4xl"
          >
            {heading}
          </motion.h1>

          {!provider && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setPickerOpen((o) => !o)}
                className="flex items-center gap-2 rounded-[4px] border border-white/20 bg-card px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary sm:text-sm"
              >
                {selectedGenre || "Genres"}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${pickerOpen ? "rotate-180" : ""}`} />
              </button>

              <AnimatePresence>
                {pickerOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="absolute left-0 top-full z-50 mt-2 grid max-h-[60vh] w-[260px] grid-cols-2 gap-x-4 gap-y-1.5 overflow-y-auto rounded-[4px] border border-white/15 bg-card p-4 shadow-2xl"
                  >
                    {GENRES.map((g) => (
                      <button
                        key={g.value || "all"}
                        onClick={() => {
                          setSelectedGenre(g.value);
                          setPickerOpen(false);
                        }}
                        className={`truncate text-left text-[13px] font-semibold transition-colors hover:underline ${
                          selectedGenre === g.value ? "text-primary font-bold" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {laneView ? (
          /* Genre lanes — horizontal, poster-first browsing */
          <div className="space-y-2">
            <PlexRow
              title={`Top 10 ${kindLabel} Today`}
              items={rankedItems.slice(0, 10)}
              isLoading={ranked.isLoading}
            />
            <PlexRow title="Trending Now" items={trending.data} isLoading={trending.isLoading} />
            {GENRES.filter((g) => g.value).map((g) => (
              <GenreLane key={g.value} type={type} genre={g.value} />
            ))}
          </div>
        ) : (
          <div className="px-4 sm:px-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-6">
              {isLoading
                ? Array.from({ length: 18 }).map((_, i) => <Skeleton key={i} className="aspect-[2/3] rounded-[4px]" />)
                : items?.map((it, i) => (
                    <motion.div
                      key={it.subjectId || it.detailPath}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: (i % 20) * 0.02 }}
                      className="w-full"
                    >
                      <PlexCard item={it} />
                    </motion.div>
                  ))}
            </div>

            {canPage && (
              <>
                <div ref={sentinelRef} className="h-4 w-full" />
                {(provider ? providerQ.isFetchingNextPage : feed.isFetchingNextPage) && (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                )}
                {!(provider ? providerQ.hasNextPage : feed.hasNextPage) && !isLoading && (items?.length ?? 0) > 0 && (
                  <p className="py-8 text-center text-sm font-semibold text-muted-foreground">
                    You've reached the end
                  </p>
                )}
              </>
            )}

            {!isLoading && (items?.length ?? 0) === 0 && (
              !provider && !isTrending && feed.isError ? (
                <div role="alert" className="py-16 text-center">
                  <p className="text-sm font-semibold text-muted-foreground">
                    This category couldn&apos;t load right now.
                  </p>
                  <button
                    type="button"
                    onClick={() => void feed.refetch()}
                    className="mt-3 text-sm font-bold text-primary underline underline-offset-4"
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <p className="py-16 text-center text-sm font-semibold text-muted-foreground">
                  Nothing here yet. Try another category.
                </p>
              )
            )}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

export default Browse;
