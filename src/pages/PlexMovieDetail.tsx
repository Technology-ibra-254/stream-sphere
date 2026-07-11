import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowLeft, Play, Plus, Check, Star } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { InlineDownloadPicker } from "@/components/InlineDownloadPicker";
import { useWatchlist } from "@/hooks/use-watchlist";
import { decodeDetail, detailPathToId, encodeDetail, type PlexItem } from "@/hooks/use-plexhd";
import { plexhd } from "@/services/plexhd";

const PlexMovieDetail = () => {
  const { detailPath: raw = "" } = useParams();
  const detailPath = decodeDetail(raw);
  const navigate = useNavigate();
  const location = useLocation() as { state?: { item?: PlexItem } };
  const [item, setItem] = useState<PlexItem | null>(location.state?.item ?? null);
  const { toggle, isInWatchlist } = useWatchlist();

  // Fallback lookup if user landed directly on the URL — try search by slug words.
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
  const runtimeMin = item.duration ? Math.round(Number(item.duration) / 60) : 0;
  const inList = isInWatchlist(tmdbLikeId, "movie");

  return (
    <div className="min-h-screen bg-background pb-24">
      <Navbar />

      {/* Backdrop */}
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
              {runtimeMin > 0 && <><span>·</span><span>{runtimeMin} min</span></>}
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
            onClick={() => navigate(`/p/watch/movie/${encodeDetail(detailPath)}`, { state: { item } })}
            className="flex items-center gap-2 bg-primary text-primary-foreground font-extrabold uppercase tracking-wide px-6 py-3 rounded-full shadow-lg shadow-primary/30"
          >
            <Play className="h-5 w-5 fill-current" /> Play
          </button>
          <button
            onClick={() => toggle({
              id: tmdbLikeId,
              type: "movie",
              title: item.title,
              poster_path: item.imageUrl ?? null,
              backdrop_path: item.imageUrl ?? null,
            })}
            className={`flex items-center gap-2 font-extrabold uppercase tracking-wide px-5 py-3 rounded-full border ${
              inList ? "bg-secondary text-foreground border-border" : "bg-background text-foreground border-border"
            }`}
          >
            {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {inList ? "In list" : "Watchlist"}
          </button>
        </div>

        {/* Inline download picker — uses plexDetailPath directly, no matching. */}
        <div className="mt-6">
          <InlineDownloadPicker
            tmdbId={tmdbLikeId}
            title={item.title}
            posterUrl={item.imageUrl}
            year={year}
            plexDetailPath={detailPath}
          />
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default PlexMovieDetail;
