import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Play,
  Plus,
  Check,
  Star,
  Info,
  VolumeX,
  Volume2,
  Sparkles,
  ChevronDown,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import PlexRow from "@/components/PlexRow";
import PlexCastRow from "@/components/PlexCastRow";
import { useWatchlist } from "@/hooks/use-watchlist";
import {
  decodeDetail,
  detailPathToId,
  encodeDetail,
  usePlexDetails,
  usePlexByGenre,
  type PlexItem,
} from "@/hooks/use-plexhd";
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

  const detailsQ = usePlexDetails(item?.subjectId);
  const details = detailsQ.data;
  const seasons = details?.resource?.seasons || [];
  const activeSeason = seasons.find((s) => s.se === season) || seasons[0];
  const epCount = activeSeason?.maxEp || 12;

  useEffect(() => {
    if (seasons.length && !seasons.find((s) => s.se === season)) {
      setSeason(seasons[0].se);
    }
  }, [seasons, season]);

  const firstGenre = useMemo(() => {
    const src = details?.subject.genre || item?.genre || "";
    return src.split(",").map((g) => g.trim()).filter(Boolean)[0] || "";
  }, [details, item]);
  const similarQ = usePlexByGenre(2, firstGenre, 1);
  const similar = (similarQ.data || []).filter((i) => i.detailPath !== detailPath).slice(0, 20);

  const [muted, setMuted] = useState(true);
  const [trailerReady, setTrailerReady] = useState(false);
  const [trailerEnded, setTrailerEnded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const trailerUrl = details?.subject.trailer?.videoAddress?.url;
  useEffect(() => { setTrailerReady(false); setTrailerEnded(false); }, [trailerUrl]);

  if (!item) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-24 px-6 text-center text-muted-foreground">Loading…</div>
      </div>
    );
  }

  const tmdbLikeId = detailPathToId(detailPath);
  const subj = details?.subject;
  const backdrop = subj?.cover?.url || item.imageUrl;
  const title = subj?.title || item.title;
  const description = subj?.description || item.description;
  const year = (subj?.releaseDate || item.releaseDate || "").slice(0, 4);
  const rawRating = subj?.imdbRatingValue || item.imdbRatingValue;
  const rating = rawRating && Number(rawRating) > 0 ? Number(rawRating).toFixed(1) : null;
  const genres = (subj?.genre || item.genre || "").split(",").map((g) => g.trim()).filter(Boolean);
  const inList = isInWatchlist(tmdbLikeId, "tv");
  const showTrailer = trailerUrl && trailerReady && !trailerEnded;

  const openEpisode = (s: number, e: number) => {
    navigate(`/p/watch/tv/${encodeDetail(detailPath)}?s=${s}&e=${e}`, { state: { item } });
  };

  const firstSeasonNum = seasons[0]?.se ?? 1;

  return (
    <div className="min-h-screen bg-background pb-24">
      <Navbar />

      <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] overflow-hidden bg-black">
        {backdrop && (
          <img
            src={backdrop}
            alt={title}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${showTrailer ? "opacity-0" : "opacity-100"}`}
          />
        )}
        {trailerUrl && (
          <video
            ref={videoRef}
            src={trailerUrl}
            autoPlay
            muted={muted}
            playsInline
            onCanPlay={() => setTrailerReady(true)}
            onEnded={() => setTrailerEnded(true)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${showTrailer ? "opacity-100" : "opacity-0"}`}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/10" />
        <div className="absolute inset-y-0 left-0 w-2/3 bg-gradient-to-r from-background/70 to-transparent hidden sm:block" />

        <button
          onClick={() => navigate(-1)}
          className="absolute top-20 left-4 z-10 flex items-center gap-1 text-sm font-bold text-foreground bg-background/60 backdrop-blur rounded-full px-3 py-1.5 hover:bg-background/80"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        {trailerUrl && showTrailer && (
          <button
            onClick={() => setMuted((m) => !m)}
            className="absolute top-20 right-4 z-10 h-10 w-10 rounded-full border border-border/70 bg-background/40 backdrop-blur flex items-center justify-center text-foreground hover:bg-background/70"
            aria-label={muted ? "Unmute trailer" : "Mute trailer"}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        )}

        <div className="absolute inset-x-0 bottom-0 hidden sm:block px-8 pb-10 z-10 max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-black text-foreground leading-tight drop-shadow-lg">
            {title}
          </h1>
          <div className="mt-3 flex items-center gap-3 text-sm font-bold text-foreground/90">
            {year && <span>{year}</span>}
            <span>· Series</span>
            {seasons.length > 0 && <span>· {seasons.length} Season{seasons.length > 1 ? "s" : ""}</span>}
            {rating && (
              <span className="inline-flex items-center gap-1 text-primary">
                <Star className="h-4 w-4 fill-primary" /> {rating}
              </span>
            )}
            <span className="rounded border border-border/70 px-1.5 text-[10px] uppercase tracking-widest">HD</span>
          </div>
        </div>
      </div>

      <div className="relative -mt-24 sm:hidden px-4 max-w-4xl mx-auto z-10">
        <h1 className="text-3xl font-black text-foreground leading-tight drop-shadow">{title}</h1>
        <p className="mt-1 text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
          {year && <span className="font-bold text-foreground/90">{year}</span>}
          <span>·</span><span>Series</span>
          {seasons.length > 0 && <><span>·</span><span>{seasons.length} Season{seasons.length > 1 ? "s" : ""}</span></>}
          {rating && (
            <span className="inline-flex items-center gap-1 ml-1 text-primary">
              <Star className="h-3 w-3 fill-primary" /> {rating}
            </span>
          )}
        </p>
      </div>

      <div className="relative px-4 sm:px-8 max-w-5xl mx-auto mt-5 sm:-mt-4">
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => openEpisode(firstSeasonNum, 1)}
            className="flex items-center gap-2 bg-primary text-primary-foreground font-black uppercase tracking-wide px-8 py-3 rounded-md shadow-lg shadow-primary/30 hover:brightness-110 transition"
          >
            <Play className="h-5 w-5 fill-current" /> Play S{firstSeasonNum} · E1
          </button>
          <button
            onClick={() => toggle({
              id: tmdbLikeId,
              type: "tv",
              title,
              poster_path: item.imageUrl ?? null,
              backdrop_path: item.imageUrl ?? null,
            })}
            className={`flex items-center gap-2 font-black uppercase tracking-wide px-6 py-3 rounded-md border transition ${
              inList
                ? "bg-secondary text-foreground border-border"
                : "bg-background/60 backdrop-blur text-foreground border-border hover:bg-secondary"
            }`}
          >
            {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            My List
          </button>
          <a
            href="#info"
            className="flex items-center gap-2 font-black uppercase tracking-wide px-6 py-3 rounded-md border border-border bg-background/60 backdrop-blur text-foreground hover:bg-secondary"
          >
            <Info className="h-4 w-4" /> More Info
          </a>
        </div>

        {genres.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {genres.map((g) => (
              <span
                key={g}
                className="text-[11px] font-black uppercase tracking-widest bg-secondary text-foreground/80 rounded-sm px-3 py-1 border-l-2 border-primary"
              >
                {g}
              </span>
            ))}
          </div>
        )}

        {description && (
          <div id="info" className="mt-6 max-w-3xl">
            <h3 className="text-[11px] font-black uppercase tracking-widest text-primary mb-2">Overview</h3>
            <p className="text-sm sm:text-base text-foreground/90 leading-relaxed">{description}</p>
          </div>
        )}

        {/* Episodes */}
        <div className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg sm:text-xl font-black text-foreground tracking-tight">Episodes</h3>
            {seasons.length > 1 && (
              <div className="relative">
                <select
                  value={season}
                  onChange={(e) => { setSeason(Number(e.target.value)); setVisibleEps(12); }}
                  className="appearance-none pr-8 pl-4 py-2 rounded-md bg-secondary text-foreground font-bold text-sm border border-border cursor-pointer"
                >
                  {seasons.map((s) => (
                    <option key={s.se} value={s.se}>Season {s.se}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Array.from({ length: Math.min(visibleEps, epCount) }).map((_, i) => {
              const e = i + 1;
              return (
                <button
                  key={e}
                  onClick={() => openEpisode(season, e)}
                  className="group flex items-center gap-4 rounded-lg bg-secondary/60 hover:bg-secondary text-left p-3 transition border border-transparent hover:border-primary/40"
                >
                  <div className="relative flex-shrink-0 w-28 aspect-video rounded-md overflow-hidden bg-background/50 flex items-center justify-center">
                    {backdrop && (
                      <img src={backdrop} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70 group-hover:opacity-100 transition" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                    <Play className="relative h-6 w-6 text-foreground fill-foreground drop-shadow" />
                    <span className="absolute bottom-1 left-1 text-[10px] font-black text-foreground bg-black/60 rounded px-1.5">
                      S{season}·E{e}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-foreground truncate">
                      Episode {e}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {title} · Season {season}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {visibleEps < epCount && (
            <button
              onClick={() => setVisibleEps((n) => Math.min(n + 12, epCount))}
              className="mt-4 w-full flex items-center justify-center gap-1 text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-foreground"
            >
              Show more <ChevronDown className="h-3 w-3" />
            </button>
          )}
          {!seasons.length && (
            <p className="mt-3 text-[11px] text-muted-foreground text-center">
              Episode list will refine once details load.
            </p>
          )}
        </div>

        {/* Cast */}
        {details?.star && <PlexCastRow cast={details.star} />}

        {/* Similar */}
        {similar.length > 0 && (
          <div className="mt-8 -mx-4 sm:-mx-8">
            <PlexRow
              title="More Like This"
              icon={<Sparkles className="h-5 w-5 text-primary" />}
              items={similar}
              isLoading={similarQ.isLoading}
            />
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

export default PlexSeriesDetail;
