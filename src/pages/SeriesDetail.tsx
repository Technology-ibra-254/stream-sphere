import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Play, Plus, Check, Download, Cast } from "lucide-react";
import { motion } from "framer-motion";
import { useWatchlist } from "@/hooks/use-watchlist";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import MovieRow from "@/components/MovieRow";
import { Skeleton } from "@/components/ui/skeleton";
import { useTVDetails, useTVVideos, useSimilarTV, useSeasonEpisodes } from "@/hooks/use-tmdb";
import { backdropUrl, posterUrl } from "@/lib/tmdb";
import { DownloadSheet } from "@/components/DownloadSheet";
import CastRow from "@/components/CastRow";

const TrailerHero = ({ youtubeId, fallback, title }: { youtubeId?: string; fallback: string; title: string }) => {
  if (!youtubeId) {
    return (
      <div className="relative w-full aspect-[4/3] sm:aspect-video bg-background overflow-hidden">
        <img src={fallback} alt={title} className="absolute inset-0 h-full w-full object-cover" />
      </div>
    );
  }
  return (
    <div className="relative w-full aspect-[4/3] sm:aspect-video bg-background overflow-hidden">
      <div className="absolute inset-0 scale-[1.6] origin-center pointer-events-none">
        <iframe
          src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=0&controls=0&modestbranding=1&showinfo=0&rel=0&iv_load_policy=3&disablekb=1&fs=0&playsinline=1&loop=1&playlist=${youtubeId}`}
          title={title}
          className="absolute inset-0 h-full w-full"
          allow="autoplay; encrypted-media"
          frameBorder={0}
        />
      </div>
      <div className="absolute top-3 left-3 z-10">
        <span className="px-2.5 py-1 rounded-md bg-background/70 backdrop-blur-md text-foreground text-[10px] font-extrabold tracking-[0.18em] uppercase border border-border">
          Trailer
        </span>
      </div>
    </div>
  );
};

const SeriesDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: show, isLoading } = useTVDetails(id!);
  const { toggle, isInWatchlist } = useWatchlist();
  const { data: videos } = useTVVideos(id!);
  const similar = useSimilarTV(id!);
  const [selectedSeason, setSelectedSeason] = useState("1");
  const episodes = useSeasonEpisodes(id!, selectedSeason);
  const [showDownload, setShowDownload] = useState(false);
  const [dlEp, setDlEp] = useState<{ s: number; e: number } | null>(null);

  const startCast = async () => {
    // Presentation API + fallback: opens the current watch URL for casting devices.
    try {
      const w = window as unknown as {
        PresentationRequest?: new (urls: string[]) => { start: () => Promise<unknown> };
      };
      if (w.PresentationRequest) {
        const req = new w.PresentationRequest([`${window.location.origin}/watch/tv/${id}?s=${selectedSeason}&e=1`]);
        await req.start().catch(() => {});
      } else {
        alert("Casting is not supported on this device/browser.");
      }
    } catch { /* ignore */ }
  };

  const trailer =
    videos?.results?.find((v) => v.type === "Trailer" && v.site === "YouTube") ||
    videos?.results?.find((v) => v.site === "YouTube");

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-16"><Skeleton className="w-full aspect-video" /></div>
      </div>
    );
  }

  if (!show) return null;

  const year = (show.first_air_date || "").slice(0, 4);
  const rating = (show as any).adult ? "18+" : "PG";
  const inList = isInWatchlist(show.id, "tv");

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="pt-16">
        <TrailerHero
          youtubeId={trailer?.key}
          fallback={backdropUrl(show.backdrop_path, "original") || posterUrl(show.poster_path)}
          title={show.name || ""}
        />
      </div>

      <div className="max-w-2xl mx-auto px-5 -mt-6 relative z-10 pb-28">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <div className="mb-3">
            <span className="text-primary font-black tracking-tighter text-xl sm:text-2xl">iBlix</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground leading-tight mb-3">
            {show.name}
          </h1>

          <div className="flex items-center gap-3 text-sm text-muted-foreground mb-6">
            {year && <span className="font-medium">{year}</span>}
            <span className="px-1.5 py-0.5 bg-secondary text-foreground text-xs font-bold rounded-sm">
              {rating}
            </span>
            {show.number_of_seasons && (
              <span>{show.number_of_seasons} Season{show.number_of_seasons > 1 ? "s" : ""}</span>
            )}
            {show.vote_average > 0 && (
              <span className="text-primary font-semibold">★ {show.vote_average.toFixed(1)}</span>
            )}
          </div>

          <button
            onClick={() => navigate(`/watch/tv/${show.id}?s=1&e=1`)}
            className="w-full flex items-center justify-center gap-2 bg-white text-black font-bold py-3 rounded-md mb-3 hover:bg-white/90 transition-colors"
          >
            <Play className="h-5 w-5 fill-current" />
            Play
          </button>

          <button
            onClick={() => setShowDownload(true)}
            className="w-full flex items-center justify-center gap-2 bg-secondary text-foreground font-bold py-3 rounded-md mb-3 hover:bg-secondary/80 transition-colors"
          >
            <Download className="h-5 w-5" />
            Download
          </button>

          <button
            onClick={() =>
              toggle({
                id: show.id,
                type: "tv",
                title: show.name || "",
                poster_path: show.poster_path,
                backdrop_path: show.backdrop_path,
              })
            }
            className="w-full flex items-center justify-center gap-2 bg-transparent border border-border text-foreground font-bold py-3 rounded-md mb-6 hover:bg-secondary/40 transition-colors"
          >
            {inList ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            {inList ? "In Watchlist" : "My List"}
          </button>

          <p className="text-sm sm:text-base text-foreground/90 leading-relaxed">{show.overview}</p>

          {show.genres && show.genres.length > 0 && (
            <p className="text-xs text-muted-foreground mt-4">
              <span className="text-muted-foreground/70">Genres: </span>
              {show.genres.map((g) => g.name).join(", ")}
            </p>
          )}
        </motion.div>

        <CastRow id={String(show.id)} type="tv" />

        {/* Episodes */}
        {show.seasons && show.seasons.length > 0 && (
          <div className="mt-8">
            <h3 className="text-lg font-extrabold text-foreground mb-3">Episodes</h3>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-3 mb-4">
              {show.seasons.filter((s) => s.season_number > 0).map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedSeason(String(s.season_number))}
                  className={`flex-shrink-0 rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${
                    selectedSeason === String(s.season_number)
                      ? "bg-white text-black"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Season {s.season_number}
                </button>
              ))}
            </div>
            <div className="space-y-3">
              {episodes.isLoading
                ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)
                : episodes.data?.episodes?.map((ep) => (
                    <motion.div
                      key={ep.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex gap-3 rounded-lg p-2 hover:bg-secondary/40 transition-colors"
                    >
                      <button
                        onClick={() => navigate(`/watch/tv/${id}?s=${selectedSeason}&e=${ep.episode_number}`)}
                        className="flex-shrink-0 w-32 aspect-video rounded-md overflow-hidden bg-secondary"
                      >
                        {ep.still_path ? (
                          <img src={posterUrl(ep.still_path, "w300")} alt={ep.name} loading="lazy" className="h-full w-full object-cover" />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                            <Play className="h-6 w-6" />
                          </div>
                        )}
                      </button>
                      <div className="flex-1 min-w-0">
                        <button
                          onClick={() => navigate(`/watch/tv/${id}?s=${selectedSeason}&e=${ep.episode_number}`)}
                          className="block text-left w-full"
                        >
                          <p className="text-sm font-bold text-foreground mb-1">
                            E{ep.episode_number}. {ep.name}
                          </p>
                          <p className="text-xs text-muted-foreground line-clamp-2">{ep.overview}</p>
                        </button>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            onClick={() => { setDlEp({ s: Number(selectedSeason), e: ep.episode_number }); setShowDownload(true); }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-foreground bg-secondary hover:bg-secondary/70 px-2.5 py-1 rounded-md"
                          >
                            <Download className="h-3.5 w-3.5" /> Download
                          </button>
                          <button
                            onClick={startCast}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-foreground bg-secondary hover:bg-secondary/70 px-2.5 py-1 rounded-md"
                          >
                            <Cast className="h-3.5 w-3.5" /> Cast
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
            </div>
          </div>
        )}

        {similar.data?.results && similar.data.results.length > 0 && (
          <div className="mt-10 -mx-5">
            <MovieRow title="More Like This" movies={similar.data.results} />
          </div>
        )}
      </div>

      <DownloadSheet
        open={showDownload}
        onClose={() => setShowDownload(false)}
        tmdbId={show.id}
        title={show.name || ""}
        originalTitle={(show as { original_name?: string }).original_name}
        posterUrl={posterUrl(show.poster_path)}
        year={(show.first_air_date || "").slice(0, 4)}
        season={dlEp?.s ?? Number(selectedSeason)}
        episode={dlEp?.e ?? 1}
      />

      <BottomNav />
    </div>
  );
};

export default SeriesDetail;
