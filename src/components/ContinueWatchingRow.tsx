import { useNavigate } from "react-router-dom";
import { Play } from "lucide-react";
import { useContinueWatching } from "@/hooks/use-watchlist";
import { encodeDetail } from "@/hooks/use-plexhd";

const ContinueWatchingRow = () => {
  const { items } = useContinueWatching();
  const navigate = useNavigate();

  // Only show entries that resolve to a PlexHD detail path — legacy TMDB entries
  // (which have no plexDetailPath) would otherwise route to broken /watch/ routes.
  const plexItems = items.filter((i) => !!i.plexDetailPath);

  if (plexItems.length === 0) return null;

  return (
    <div className="px-4 sm:px-6 max-w-7xl mx-auto">
      <h2 className="text-lg font-bold text-foreground mb-3">▶️ Continue Watching</h2>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-4">
        {plexItems.map((item) => {
          const enc = encodeDetail(item.plexDetailPath!);
          const path =
            item.type === "tv"
              ? `/p/watch/tv/${enc}?s=${item.season || 1}&e=${item.episode || 1}`
              : `/p/watch/movie/${enc}`;
          return (
            <div
              key={`${item.type}-${item.plexDetailPath}-${item.season || 0}-${item.episode || 0}`}
              onClick={() => navigate(path)}
              className="flex-shrink-0 w-[200px] sm:w-[240px] cursor-pointer group"
            >
              <div className="relative aspect-video rounded-lg overflow-hidden bg-secondary mb-2">
                {item.poster_path && (
                  <img
                    src={item.poster_path}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                )}
                <div className="absolute inset-0 bg-background/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Play className="h-8 w-8 text-primary fill-primary" />
                </div>
                {item.progress && item.duration ? (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${Math.min(100, Math.max(2, (item.progress / item.duration) * 100))}%` }}
                    />
                  </div>
                ) : null}
              </div>
              <p className="text-xs font-medium text-foreground truncate">{item.title}</p>
              {item.type === "tv" && item.season && item.episode && (
                <p className="text-xs text-muted-foreground">S{item.season} E{item.episode}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ContinueWatchingRow;
