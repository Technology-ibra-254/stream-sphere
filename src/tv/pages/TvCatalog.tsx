import { useMemo } from "react";
import { PlexHDSearchItem } from "@/services/plexhd";
import { usePlexRanking, usePlexTrending, usePlexHome } from "@/hooks/use-plexhd";
import { useWatchlist } from "@/hooks/use-watchlist";
import { TvPoster } from "../components/TvPoster";

export type CatalogKind = "movies" | "series" | "trending" | "popular" | "mylist";

const TITLES: Record<CatalogKind, string> = {
  movies: "Movies",
  series: "Series",
  trending: "Trending",
  popular: "Popular",
  mylist: "My List",
};

export default function TvCatalog({
  kind,
  onOpen,
}: {
  kind: CatalogKind;
  onOpen: (item: PlexHDSearchItem) => void;
}) {
  const ranking = usePlexRanking(kind === "movies" ? "movie" : kind === "series" ? "tv" : "all");
  const trending = usePlexTrending();
  const home = usePlexHome();
  const { items: listed } = useWatchlist();

  const items = useMemo<PlexHDSearchItem[]>(() => {
    if (kind === "trending") return (trending.data as PlexHDSearchItem[]) || [];
    if (kind === "popular") {
      const rows = (home.data as { items?: PlexHDSearchItem[] }[]) || [];
      return rows.flatMap((r) => r.items || []).slice(0, 60);
    }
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
    return (ranking.data as PlexHDSearchItem[]) || [];
  }, [kind, ranking.data, trending.data, home.data, listed]);

  return (
    <div style={{ paddingTop: 96 }}>
      <h1 className="tv-row-title" style={{ fontSize: 40, marginBottom: 16 }}>
        {TITLES[kind]}
      </h1>
      {items.length === 0 ? (
        <p className="tv-panel-text" style={{ padding: "0 32px" }}>
          {kind === "mylist" ? "Your list is empty. Add titles to see them here." : "Loading…"}
        </p>
      ) : (
        <div className="tv-grid">
          {items.map((it, i) => (
            <TvPoster
              key={it.subjectId + i}
              item={it}
              onSelect={onOpen}
              autoFocus={i === 0}
              showDownload
              onDownload={onOpen}
            />
          ))}
        </div>
      )}
    </div>
  );
}
