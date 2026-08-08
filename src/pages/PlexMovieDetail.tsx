import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Play, Plus, Check, Star, Info, VolumeX, Volume2, Zap, Download } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import PlexRow from "@/components/PlexRow";
import PlexCastRow from "@/components/PlexCastRow";
import { InlineDownloadPicker } from "@/components/InlineDownloadPicker";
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
import { scrollBehavior } from "@/lib/scroll";

const PlexMovieDetail = () => {
  const { detailPath: raw = "" } = useParams();
  const detailPath = decodeDetail(raw);
  const navigate = useNavigate();
  const location = useLocation() as { state?: { item?: PlexItem } };
  const [item, setItem] = useState<PlexItem | null>(location.state?.item ?? null);
  const { toggle, isInWatchlist } = useWatchlist();

  // Fallback lookup if user landed directly on the URL.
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

  // Similar titles via first genre.
  const firstGenre = useMemo(() => {
    const src = details?.subject?.genre || item?.genre || "";
    return src.split(",").map((g) => g.trim()).filter(Boolean)[0] || "";
  }, [details, item]);
  const similarQ = usePlexByGenre(1, firstGenre, 1);
  const similar = (similarQ.data || []).filter((i) => i.detailPath !== detailPath).slice(0, 20);

  // Trailer state
  const [muted, setMuted] = useState(false);
  const [trailerReady, setTrailerReady] = useState(false);
  const [trailerEnded, setTrailerEnded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const trailerUrl = details?.subject?.trailer?.videoAddress?.url;

  useEffect(() => {
    setTrailerReady(false);
    setTrailerEnded(false);
  }, [trailerUrl]);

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
  const runtimeMin = subj?.duration ? Math.round(Number(subj.duration) / 60) : item.duration ? Math.round(Number(item.duration) / 60) : 0;
  const inList = isInWatchlist(tmdbLikeId, "movie");
  const showTrailer = trailerUrl && trailerReady && !trailerEnded;

  return (
    <div className="min-h-screen bg-background pb-24">
      <Navbar />

      {/* Netflix-style hero */}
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
        {/* Gradients */}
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

        {/* Title block over hero (desktop) */}
        <div className="absolute inset-x-0 bottom-0 hidden sm:block px-8 pb-10 z-10 max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-black text-foreground leading-tight drop-shadow-lg">
            {title}
          </h1>
          <div className="mt-3 flex items-center gap-3 text-sm font-bold text-foreground/90">
            {year && <span>{year}</span>}
            {runtimeMin > 0 && <span>· {runtimeMin} min</span>}
            {rating && (
              <span className="inline-flex items-center gap-1 text-primary">
                <Star className="h-4 w-4 fill-primary" /> {rating}
              </span>
            )}
            <span className="rounded border border-border/70 px-1.5 text-[10px] uppercase tracking-widest">HD</span>
          </div>
        </div>
      </div>

      {/* Mobile title + meta */}
      <div className="relative -mt-24 sm:hidden px-4 max-w-4xl mx-auto z-10">
        <h1 className="text-3xl font-black text-foreground leading-tight drop-shadow">{title}</h1>
        <p className="mt-1 text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
          {year && <span className="font-bold text-foreground/90">{year}</span>}
          {runtimeMin > 0 && <><span>·</span><span>{runtimeMin} min</span></>}
          {item.countryName && <><span>·</span><span>{item.countryName}</span></>}
          {rating && (
            <span className="inline-flex items-center gap-1 ml-1 text-primary">
              <Star className="h-3 w-3 fill-primary" /> {rating}
            </span>
          )}
        </p>
      </div>

      <div className="relative px-4 sm:px-8 max-w-5xl mx-auto mt-5 sm:-mt-4">
        {/* Action buttons — Netflix style */}
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => navigate(`/p/watch/movie/${encodeDetail(detailPath)}`, { state: { item } })}
            className="flex items-center gap-2 bg-white text-black font-black uppercase tracking-wide px-8 py-3 rounded-md shadow-lg hover:brightness-110 transition"
          >
            <Play className="h-5 w-5 fill-current" /> Play
          </button>
          <button
            onClick={() => toggle({
              id: tmdbLikeId,
              type: "movie",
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
            {inList ? "My List" : "My List"}
          </button>
          <button
            onClick={() => {
              document.getElementById("downloads")?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
            }}
            className="flex items-center gap-2 font-black uppercase tracking-wide px-6 py-3 rounded-md border border-white/10 bg-neutral-800 text-white hover:bg-neutral-700 transition"
          >
            <Download className="h-4 w-4" /> Download
          </button>
          <a
            href="#info"
            className="flex items-center gap-2 font-black uppercase tracking-wide px-6 py-3 rounded-md border border-border bg-background/60 backdrop-blur text-foreground hover:bg-secondary"
          >
            <Info className="h-4 w-4" /> More Info
          </a>
        </div>

        {/* Genres */}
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

        {/* Overview */}
        {description && (
          <div id="info" className="mt-6 max-w-3xl">
            <h3 className="text-[11px] font-black uppercase tracking-widest text-primary mb-2">Overview</h3>
            <p className="text-sm sm:text-base text-foreground/90 leading-relaxed">{description}</p>
          </div>
        )}

        {/* Info grid */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm max-w-3xl">
          {item.countryName && (
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Country</p>
              <p className="font-bold text-foreground">{item.countryName}</p>
            </div>
          )}
          {year && (
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Released</p>
              <p className="font-bold text-foreground">{year}</p>
            </div>
          )}
          {runtimeMin > 0 && (
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Runtime</p>
              <p className="font-bold text-foreground">{runtimeMin} min</p>
            </div>
          )}
          {subj?.imdbRatingCount ? (
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Votes</p>
              <p className="font-bold text-foreground">{subj.imdbRatingCount.toLocaleString()}</p>
            </div>
          ) : null}
        </div>

        {/* Cast */}
        {details?.star && <PlexCastRow cast={details.star} />}

        {/* Inline downloads */}
        <div id="downloads" className="mt-10 scroll-mt-24">
          <InlineDownloadPicker
            tmdbId={tmdbLikeId}
            title={title}
            posterUrl={item.imageUrl}
            year={year}
            plexDetailPath={detailPath}
          />
        </div>

        {/* Similar */}
        {similar.length > 0 && (
          <div className="mt-8 -mx-4 sm:-mx-8">
            <PlexRow
              title="More Like This"
              icon={<Zap className="h-5 w-5 text-primary" />}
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

export default PlexMovieDetail;
