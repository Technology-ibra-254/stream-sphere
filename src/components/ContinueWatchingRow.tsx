import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Play, Info } from "lucide-react";
import { useContinueWatching } from "@/hooks/use-watchlist";
import { encodeDetail } from "@/hooks/use-plexhd";
import { isSafeForHomepage } from "@/lib/homepage-content";

const ContinueWatchingRow = () => {
  const { items } = useContinueWatching();
  const navigate = useNavigate();

  const plexItems = items.filter((i) => !!i.plexDetailPath && isSafeForHomepage(i));
  if (plexItems.length === 0) return null;

  return (
    <section className="home-shelf mx-auto max-w-[1600px] px-4 pt-5 sm:px-7 sm:pt-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[18px] font-bold tracking-tight text-foreground sm:text-[21px]">
          Continue Watching
        </h2>
        <Link to="/me" className="inline-flex items-center gap-1 rounded-[4px] border border-border px-2.5 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          See all <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="flex gap-2.5 overflow-x-auto scrollbar-hide pb-2 sm:gap-3 [transform:translateZ(0)]">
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
              className="group w-[220px] flex-shrink-0 sm:w-[270px] xl:w-[300px]"
            >
              <button
                onClick={() => navigate(path)}
                aria-label={`Continue watching ${item.title}`}
                className="relative aspect-video w-full overflow-hidden rounded-[4px] bg-secondary shadow-sm transition-transform duration-200 group-hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {item.poster_path && (
                  <img
                    src={item.poster_path}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/70 bg-black/50 opacity-90 shadow-lg backdrop-blur transition-transform group-hover:scale-110">
                    <Play className="h-5 w-5 fill-white text-white" strokeWidth={0} />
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
                  aria-label={`More about ${item.title}`}
                  className="flex-shrink-0 h-7 w-7 rounded-full border border-border text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center justify-center transition-colors"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default ContinueWatchingRow;
