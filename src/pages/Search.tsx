import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search as SearchIcon } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { AnimatedPlexCard } from "@/components/PlexCard";
import { Skeleton } from "@/components/ui/skeleton";
import { plexhd } from "@/services/plexhd";

const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      if (query) setSearchParams({ q: query });
    }, 400);
    return () => clearTimeout(timer);
  }, [query, setSearchParams]);

  const { data, isLoading } = useQuery({
    queryKey: ["plex-search", debouncedQuery],
    queryFn: () => plexhd.search(debouncedQuery),
    enabled: debouncedQuery.trim().length >= 2,
  });

  const results = (data?.items ?? []).filter((r) => r.type === 1 || r.type === 2);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-20 pb-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="relative mb-8">
          <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movies and TV shows..."
            className="w-full h-12 rounded-xl border border-border bg-card pl-12 pr-4 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {debouncedQuery.length >= 2 && (
          <>
            <p className="text-sm text-muted-foreground mb-4">
              {isLoading ? "Searching..." : `${results.length} results for "${debouncedQuery}"`}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
              {isLoading
                ? Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="aspect-[2/3] rounded-lg" />)
                : results.map((item, i) => (
                    <AnimatedPlexCard key={item.detailPath} item={item} index={i} />
                  ))}
            </div>
          </>
        )}

        {!debouncedQuery && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <SearchIcon className="h-16 w-16 text-muted-foreground/30 mb-4" />
            <p className="text-lg text-muted-foreground">Search for movies and TV shows</p>
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default Search;
