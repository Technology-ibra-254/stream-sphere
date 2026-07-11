import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowLeft, Play, Plus, Check, Star, ChevronDown } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { useWatchlist } from "@/hooks/use-watchlist";
import { decodeDetail, detailPathToId, encodeDetail, type PlexItem } from "@/hooks/use-plexhd";
import { plexhd } from "@/services/plexhd";

const PlexSeriesDetail = () => {
  const { detailPath: raw = "" } = useParams();
  const detailPath = decodeDetail(raw);
  const navigate = useNavigate();
  const location = useLocation() as { state?: { item?: PlexItem } };
  const [item, setItem] = useState<PlexItem | null>(location.state?.item ?? null);
  const { toggle, isInWatchlist } = useWatchlist();

  const [season, setSeason] = useState(1);
  const [visibleEps, setVisibleEps] = useState(12);
  const [seasonCount, setSeasonCount] = useState(5);

  useEffect(() => {
    if (item) return;
    const guess = detailPath.replace(/-[a-zA-Z0-9]{8,}$/, "").replace(/-/g, " ").trim();
    if (!guess) return;
    (async () => {
      try {
        const r = await plexhd.search(guess);
        const found = r.items?.find((i) => i.detailPath === detailPath) || r.items?.[0];
        if (found) setItem(found);
      } catch { /* ignore */ }
    })();
  }, [detailPath, item]);

  if (!item) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-24 px-6 text-center text-muted-foreground">Loading…</div>
      </div>
    );
  }

  const tmdbLikeId = detailPathToId(detailPath);
  const year = (item.releaseDate || "").slice(0, 4);
  const rating = item.imdbRatingValue && Number(item.imdbRatingValue) > 0 ? Number(item.imdbRatingValue).toFixed(1) : null;
  const genres = (item.genre || "").split(",").map((g) => g.trim()).filter(Boolean);
  const inList = isInWatchlist(tmdbLikeId, "tv");

  const openEpisode = (s: number, e: number) => {
    navigate(`/p/watch/tv/${encodeDetail(detailPath)}?s=${s}&e=${e}`, { state: { item } });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <Navbar />

      <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] overflow-hidden">
        {item.imageUrl && (
          <img src={item.imageUrl} alt={item.title} className="absolute inset-0 h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/20" />
        <button
          onClick={() => navigate(-1)}
          className="absolute top-20 left-4 z-10 flex items-center gap-1 text-sm font-bold text-foreground/90 bg-background/60 backdrop-blur rounded-full px-3 py-1.5"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
      </div>

      <div className="relative -mt-24 sm:-mt-32 px-4 sm:px-6 max-w-4xl mx-auto">
        <div className="flex gap-4 sm:gap-6 items-end">
          {item.imageUrl && (
            <img
              src={item.imageUrl}
              alt={item.title}
              className="w-28 sm:w-40 aspect-[2/3] object-cover rounded-xl shadow-2xl ring-1 ring-border"
            />
          )}
          <div className="flex-1 min-w-0 pb-2">
            <h1 className="text-2xl sm:text-4xl font-extrabold text-foreground leading-tight">{item.title}</h1>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground flex items-center gap-2 flex-wrap">
              {year && <span className="font-bold text-foreground/90">{year}</span>}
              <span>·</span><span>Series</span>
              {item.countryName && <><span>·</span><span>{item.countryName}</span></>}
              {rating && (
                <span className="inline-flex items-center gap-1 ml-1">
                  <Star className="h-3 w-3 text-primary fill-primary" /> {rating}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {genres.map((g) => (
            <span key={g} className="text-[11px] font-bold uppercase tracking-wide bg-secondary text-foreground/80 rounded-full px-3 py-1">
              {g}
            </span>
          ))}
        </div>

        {item.description && (
          <p className="mt-4 text-sm sm:text-base text-muted-foreground leading-relaxed">
            {item.description}
          </p>
        )}

        <div className="mt-5 flex gap-3">
          <button
            onClick={() => openEpisode(1, 1)}
            className="flex items-center gap-2 bg-primary text-primary-foreground font-extrabold uppercase tracking-wide px-6 py-3 rounded-full shadow-lg shadow-primary/30"
          >
            <Play className="h-5 w-5 fill-current" /> Play S1 · E1
          </button>
          <button
            onClick={() => toggle({
              id: tmdbLikeId,
              type: "tv",
              title: item.title,
              poster_path: item.imageUrl ?? null,
              backdrop_path: item.imageUrl ?? null,
            })}
            className="flex items-center gap-2 font-extrabold uppercase tracking-wide px-5 py-3 rounded-full border bg-background text-foreground border-border"
          >
            {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {inList ? "In list" : "Watchlist"}
          </button>
        </div>

        {/* Season pills */}
        <div className="mt-8">
          <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground mb-2">Season</p>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: seasonCount }).map((_, i) => {
              const s = i + 1;
              return (
                <button
                  key={s}
                  onClick={() => { setSeason(s); setVisibleEps(12); }}
                  className={`rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${
                    season === s ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground/80 hover:bg-accent"
                  }`}
                >
                  Season {s}
                </button>
              );
            })}
            <button
              onClick={() => setSeasonCount((n) => n + 5)}
              className="rounded-full px-3 py-1.5 text-xs font-bold text-muted-foreground hover:text-foreground"
            >
              + more
            </button>
          </div>
        </div>

        {/* Episode grid */}
        <div className="mt-4">
          <p className="text-[11px] font-black uppercase tracking-widest text-muted-foreground mb-2">Episodes</p>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {Array.from({ length: visibleEps }).map((_, i) => {
              const e = i + 1;
              return (
                <button
                  key={e}
                  onClick={() => openEpisode(season, e)}
                  className="aspect-square rounded-lg bg-secondary hover:bg-primary hover:text-primary-foreground text-foreground font-black text-sm transition-colors flex flex-col items-center justify-center"
                >
                  <span className="text-[10px] font-bold text-muted-foreground">EP</span>
                  <span>{e}</span>
                </button>
              );
            })}
          </div>
          <button
            onClick={() => setVisibleEps((n) => n + 12)}
            className="mt-3 w-full flex items-center justify-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground"
          >
            Show more episodes <ChevronDown className="h-3 w-3" />
          </button>
          <p className="mt-2 text-[11px] text-muted-foreground text-center">
            Tap any episode to play — unavailable episodes will show a source error on the player.
          </p>
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default PlexSeriesDetail;
