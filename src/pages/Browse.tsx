import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import PlexCard from "@/components/PlexCard";
import { Skeleton } from "@/components/ui/skeleton";
import { usePlexByGenre, usePlexRanking, usePlexTrending, usePlexProvider } from "@/hooks/use-plexhd";
import { getProvider } from "@/lib/providers";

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

  const ranked = usePlexRanking(type === 2 ? "tv" : "movie");
  const trending = usePlexTrending();
  const allByType = usePlexByGenre(type, "__all__"); // sentinel — see hook
  const filtered = usePlexByGenre(type, selectedGenre);
  const providerQ = usePlexProvider(provider?.titles, provider?.id ?? "none");

  const isTrending = sort === "trending";
  const showGenre = !!selectedGenre;
  const rankedItems = ranked.data ?? [];
  const items = provider
    ? providerQ.data
    : showGenre
      ? filtered.data
      : isTrending
        ? trending.data
        : rankedItems.length > 0
          ? rankedItems
          : allByType.data;
  const isLoading = provider
    ? providerQ.isLoading
    : showGenre
      ? filtered.isLoading
      : isTrending
        ? trending.isLoading
        : ranked.isLoading || (rankedItems.length === 0 && allByType.isLoading);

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
      </div>
      <BottomNav />
    </div>
  );
};

export default Browse;
