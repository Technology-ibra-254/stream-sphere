import { Link, useNavigate } from "react-router-dom";
import { Play, Info } from "lucide-react";
import { useContinueWatching } from "@/hooks/use-watchlist";
import { encodeDetail } from "@/hooks/use-plexhd";

const ContinueWatchingRow = () => {
  const { items } = useContinueWatching();
  const navigate = useNavigate();

  const plexItems = items.filter((i) => !!i.plexDetailPath);
  if (plexItems.length === 0) return null;

  return (
    <div className="px-4 sm:px-6 max-w-7xl mx-auto pt-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg sm:text-xl font-extrabold text-foreground tracking-tight">Continue Watching</h2>
        <Link to="/me" className="text-xs font-bold text-muted-foreground hover:text-foreground">See All</Link>
      </div>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-3 [transform:translateZ(0)]">
        {plexItems.map((item) => {
          const enc = encodeDetail(item.plexDetailPath!);
          const path =
            item.type === "tv"
              ? `/p/watch/tv/${enc}?s=${item.season || 1}&e=${item.episode || 1}`
              : `/p/watch/movie/${enc}`;
          const detailPath =
            item.type === "tv" ? `/p/tv/${enc}` : `/p/movie/${enc}`;
          const pct = item.progress && item.duration
            ? Math.min(100, Math.max(3, (item.progress / item.duration) * 100))
            : 0;
          return (
            <div
              key={`${item.type}-${item.plexDetailPath}-${item.season || 0}-${item.episode || 0}`}
              className="flex-shrink-0 w-[210px] sm:w-[260px] group"
            >
              <button
                onClick={() => navigate(path)}
                className="relative w-full aspect-video rounded-2xl overflow-hidden bg-secondary border border-border/50 focus:outline-none"
              >
                {item.poster_path && (
                  <img
                    src={item.poster_path}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="h-11 w-11 rounded-full bg-black/50 ring-1 ring-white/40 flex items-center justify-center">
                    <Play className="h-5 w-5 text-white fill-white" strokeWidth={0} />
                  </span>
                </div>
                {pct > 0 && (
                  <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/20">
                    <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                )}
              </button>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-foreground truncate">{item.title}</p>
                  {item.type === "tv" && item.season && item.episode && (
                    <p className="text-[11px] font-bold text-muted-foreground">S{item.season} E{item.episode}</p>
                  )}
                </div>
                <button
                  onClick={() => navigate(detailPath)}
                  aria-label="Info"
                  className="flex-shrink-0 h-7 w-7 rounded-full border border-border text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center justify-center transition-colors"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ContinueWatchingRow;
