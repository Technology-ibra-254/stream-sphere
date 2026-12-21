import { useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Search, X } from "lucide-react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import BottomNav from "@/components/BottomNav";
import PlexCard from "@/components/PlexCard";
import { Skeleton } from "@/components/ui/skeleton";
import { plexhd, type PlexHDPager, type PlexHDSearchItem } from "@/services/plexhd";
import { useAuth } from "@/contexts/AuthContext";

interface SearchPage {
  items: PlexHDSearchItem[];
  pager?: PlexHDPager;
}

const CatalogSearch = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [params, setParams] = useSearchParams();
  const query = (params.get("q") ?? "").trim();
  const [input, setInput] = useState(query);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const results = useInfiniteQuery<SearchPage, Error, { pages: SearchPage[]; pageParams: number[] }, string[], number>({
    queryKey: ["catalog-search", query],
    enabled: !!user && !authLoading && query.length >= 2,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => plexhd.search(query, pageParam),
    getNextPageParam: (last, _allPages, lastPageParam) => {
      if (!last.pager?.hasMore || !last.items?.length) return undefined;
      const next = Number(last.pager.nextPage ?? lastPageParam + 1);
      return Number.isInteger(next) && next > lastPageParam ? next : undefined;
    },
    retry: false,
    staleTime: 10 * 60 * 1000,
  });

  const items = useMemo(() => {
    const seen = new Set<string>();
    const output: PlexHDSearchItem[] = [];
    for (const page of results.data?.pages ?? []) {
      for (const item of page.items ?? []) {
        if (!item.detailPath || seen.has(item.detailPath)) continue;
        seen.add(item.detailPath);
        output.push(item);
      }
    }
    return output;
  }, [results.data]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && results.hasNextPage && !results.isFetchingNextPage) {
        void results.fetchNextPage();
      }
    }, { rootMargin: "600px" });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [results.hasNextPage, results.isFetchingNextPage, results.fetchNextPage]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = input.trim();
    if (!user) {
      navigate("/profile?view=signin");
      return;
    }
    if (value.length >= 2) setParams({ q: value });
  };

  if (!authLoading && !user) return <Navigate to="/profile?view=signin" replace />;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)]">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <button onClick={() => navigate(-1)} aria-label="Back" className="flex h-10 w-10 shrink-0 items-center justify-center">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <form onSubmit={submit} className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              autoFocus
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Search films and series"
              className="h-11 w-full rounded-[4px] border border-white/15 bg-secondary pl-10 pr-10 text-sm outline-none transition-colors focus:border-primary/80"
            />
            {input && (
              <button type="button" onClick={() => setInput("")} aria-label="Clear search" className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-muted-foreground">
                <X className="h-4 w-4" />
              </button>
            )}
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6">
        {query && <h1 className="mb-5 text-xl font-black">Results for “{query}”</h1>}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {results.isLoading
            ? Array.from({ length: 12 }).map((_, index) => <Skeleton key={index} className="aspect-[2/3] rounded-[4px]" />)
            : items.map((item) => <PlexCard key={item.detailPath} item={item} showMeta />)}
        </div>
        <div ref={sentinelRef} className="h-4" />
        {results.isFetchingNextPage && <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
        {!results.isLoading && query && items.length === 0 && <p className="py-16 text-center text-muted-foreground">No films or series found.</p>}
      </main>
      <BottomNav />
    </div>
  );
};

export default CatalogSearch;