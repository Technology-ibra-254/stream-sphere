import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import PlexCard from "@/components/PlexCard";
import { Skeleton } from "@/components/ui/skeleton";
import {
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

const Browse = () => {
  const [searchParams] = useSearchParams();
  const sort = searchParams.get("sort"); // "trending" | "popular" | null
  const typeParam = searchParams.get("type");
  const genreParam = searchParams.get("genre") || "";
  const providerId = searchParams.get("provider");
  const provider = getProvider(providerId);
  const type: 1 | 2 = typeParam === "tv" ? 2 : 1;
  const [selectedGenre, setSelectedGenre] = useState(genreParam);

  // Keep the chip selection in sync when arriving from the Categories picker.
  useEffect(() => setSelectedGenre(genreParam), [genreParam]);

  const isTrending = sort === "trending";
  const showGenre = !!selectedGenre;

  const ranked = usePlexRanking(type === 2 ? "tv" : "movie");
  const trending = usePlexTrending();
  const providerQ = usePlexProviderInfinite(provider?.titles, provider?.id ?? "none");
  // Endless scroll feed — genre filter, or the whole type when no genre is set.
  const feed = usePlexByGenreInfinite(type, selectedGenre || "__all__");

  const feedItems = useMemo(() => {
    const seen = new Set<string>();
    const out: NonNullable<typeof trending.data> = [];
    for (const page of feed.data?.pages ?? []) {
      for (const it of page.items ?? []) {
        if (!it?.detailPath || seen.has(it.detailPath)) continue;
        seen.add(it.detailPath);
        out.push(it);
      }
    }
    return out;
  }, [feed.data]);

  const rankedItems = ranked.data ?? [];
  const providerItems = useMemo(() => {
    const seen = new Set<string>();
    return (providerQ.data?.pages ?? []).flatMap((page) => page.items ?? []).filter((item) => {
      if (!item.detailPath || seen.has(item.detailPath)) return false;
      seen.add(item.detailPath);
      return true;
    });
  }, [providerQ.data]);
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


  const heading = provider
    ? `${provider.name} Movies & Series`
    : showGenre
      ? `${selectedGenre} ${type === 2 ? "Series" : "Movies"}`
      : isTrending
        ? "Trending Now"
        : sort === "popular"
          ? `Popular ${type === 2 ? "TV Series" : "Movies"}`
          : `Browse ${type === 2 ? "TV Series" : "Movies"}`;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-8 pb-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-2xl sm:text-3xl font-bold text-foreground mb-6">
          {heading}
        </motion.h1>

        {!provider && (
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-4 mb-6">
            {GENRES.map((g) => (
              <button
                key={g.value || "all"}
                onClick={() => setSelectedGenre(g.value)}
                className={`flex-shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  selectedGenre === g.value
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-accent"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
          {isLoading
            ? Array.from({ length: 18 }).map((_, i) => <Skeleton key={i} className="aspect-[2/3] rounded-lg" />)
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
          <p className="py-16 text-center text-sm font-semibold text-muted-foreground">
            Nothing here yet. Try another category.
          </p>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

export default Browse;
