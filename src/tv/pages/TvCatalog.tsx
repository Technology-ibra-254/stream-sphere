import { useEffect, useMemo, useRef } from "react";
import { PlexHDSearchItem } from "@/services/plexhd";
import { usePlexTrending, usePlexRanking, usePlexProvider } from "@/hooks/use-plexhd";
import { useWatchlist } from "@/hooks/use-watchlist";
import { useTvFilterInfinite, flattenPages } from "../hooks/use-tv-catalog";
import { TvPoster } from "../components/TvPoster";
import { PROVIDERS } from "@/lib/providers";
import { Loader2 } from "lucide-react";

/**
 * Catalogue kinds:
 *   movies | series | trending | popular | mylist
 *   genre:<1|2>:<Genre>
 *   provider:<providerId>
 */
export type CatalogKind = string;

function titleFor(kind: CatalogKind) {
  if (kind.startsWith("genre:")) return kind.split(":")[2] ?? "Category";
  if (kind.startsWith("provider:")) {
    const id = kind.split(":")[1];
    return PROVIDERS.find((p) => p.id === id)?.name ?? "Network";
  }
  return (
    {
      movies: "Movies",
      series: "Series",
      trending: "Trending",
      popular: "Popular",
      mylist: "My List",
    } as Record<string, string>
  )[kind] ?? "Browse";
}

export default function TvCatalog({
  kind,
  onOpen,
}: {
  kind: CatalogKind;
  onOpen: (item: PlexHDSearchItem) => void;
}) {
  const isGenre = kind.startsWith("genre:");
  const isProvider = kind.startsWith("provider:");
  const genreType = isGenre ? (Number(kind.split(":")[1]) === 2 ? 2 : 1) : 1;
  const genreName = isGenre ? kind.split(":")[2] : undefined;

  const useFilter = kind === "movies" || kind === "series" || isGenre;
  const filterType: 1 | 2 = isGenre ? (genreType as 1 | 2) : kind === "series" ? 2 : 1;

  const infinite = useTvFilterInfinite(filterType, genreName, useFilter);
  const trending = usePlexTrending(kind === "trending");
  const ranking = usePlexRanking("all", kind === "popular");
  const provider = PROVIDERS.find((p) => p.id === kind.split(":")[1]);
  const providerQ = usePlexProvider(isProvider ? provider?.titles : undefined, provider?.id ?? "");
  const { items: listed } = useWatchlist();

  const items = useMemo<PlexHDSearchItem[]>(() => {
    if (useFilter) return flattenPages(infinite.data?.pages);
    if (kind === "trending") return (trending.data as PlexHDSearchItem[]) || [];
    if (kind === "popular") return (ranking.data as PlexHDSearchItem[]) || [];
    if (isProvider) return (providerQ.data as PlexHDSearchItem[]) || [];
    if (kind === "mylist") {
      return listed
        .filter((i) => !!i.plexDetailPath)
        .map((i) => ({
          subjectId: String(i.id),
          type: i.type === "tv" ? 2 : 1,
          title: i.title,
          imageUrl: i.poster_path,
          detailPath: i.plexDetailPath || "",
        }));
    }
    return [];
  }, [
    useFilter, infinite.data, kind, trending.data, ranking.data,
    isProvider, providerQ.data, listed,
  ]);

  const loading =
    (useFilter && infinite.isLoading) ||
    (kind === "trending" && trending.isLoading) ||
    (kind === "popular" && ranking.isLoading) ||
    (isProvider && providerQ.isLoading);

  // Infinite scroll: fetch the next page when the sentinel scrolls into view.
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!useFilter || !sentinel.current) return;
    const el = sentinel.current;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && infinite.hasNextPage && !infinite.isFetchingNextPage) {
          infinite.fetchNextPage();
        }
      },
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [useFilter, infinite]);

  return (
    <div style={{ paddingTop: 96 }}>
      <h1 className="tv-row-title" style={{ fontSize: 40, marginBottom: 16 }}>
        {titleFor(kind)}
      </h1>

      {loading && items.length === 0 && (
        <div className="tv-grid">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="tv-skeleton" />
          ))}
        </div>
      )}

      {!loading && items.length === 0 && (
        <p className="tv-panel-text" style={{ padding: "0 32px" }}>
          {kind === "mylist"
            ? "Your list is empty. Add titles from any detail page and they will appear here."
            : "Nothing to show here right now. Press Back and try another section."}
        </p>
      )}

      {items.length > 0 && (
        <div className="tv-grid">
          {items.map((it, i) => (
            <TvPoster
              key={it.detailPath + i}
              item={it}
              onSelect={onOpen}
              autoFocus={i === 0}
              showDownload
              onDownload={onOpen}
            />
          ))}
        </div>
      )}

      {useFilter && (
        <div ref={sentinel} style={{ height: 80, display: "grid", placeItems: "center" }}>
          {infinite.isFetchingNextPage && <Loader2 className="animate-spin" size={30} />}
        </div>
      )}
    </div>
  );
}
