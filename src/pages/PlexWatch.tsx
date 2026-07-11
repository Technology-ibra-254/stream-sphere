import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Check } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import VideoPlayer from "@/components/VideoPlayer";
import { Button } from "@/components/ui/button";
import { useWatchlist, useContinueWatching } from "@/hooks/use-watchlist";
import { decodeDetail, detailPathToId, type PlexItem } from "@/hooks/use-plexhd";
import { plexhd } from "@/services/plexhd";
import { InlineDownloadPicker } from "@/components/InlineDownloadPicker";

interface Props {
  mediaType: "movie" | "tv";
}

const PlexWatch = ({ mediaType }: Props) => {
  const { detailPath: raw = "" } = useParams();
  const detailPath = decodeDetail(raw);
  const [params] = useSearchParams();
  const season = mediaType === "tv" ? Number(params.get("s") || "1") : 0;
  const episode = mediaType === "tv" ? Number(params.get("e") || "1") : 0;
  const navigate = useNavigate();
  const location = useLocation() as { state?: { item?: PlexItem } };
  const [item, setItem] = useState<PlexItem | null>(location.state?.item ?? null);
  const { toggle, isInWatchlist } = useWatchlist();
  const { upsert } = useContinueWatching();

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

  const tmdbLikeId = detailPathToId(detailPath);
  const title = item?.title || detailPath.replace(/-/g, " ");
  const year = (item?.releaseDate || "").slice(0, 4);
  const runtimeMin = item?.duration ? Math.round(Number(item.duration) / 60) : undefined;
  const inList = isInWatchlist(tmdbLikeId, mediaType);

  useEffect(() => {
    if (!item) return;
    upsert({
      id: tmdbLikeId,
      type: mediaType,
      title: item.title,
      poster_path: item.imageUrl ?? null,
      backdrop_path: item.imageUrl ?? null,
      season: mediaType === "tv" ? season : undefined,
      episode: mediaType === "tv" ? episode : undefined,
      plexDetailPath: detailPath,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.detailPath, season, episode]);

  return (
    <div className="relative min-h-screen bg-background">
      <Navbar />
      <div className="pt-16">
        <VideoPlayer
          tmdbId={tmdbLikeId}
          type={mediaType}
          title={title}
          year={year}
          runtimeMinutes={runtimeMin}
          season={season}
          episode={episode}
          posterUrl={item?.imageUrl}
          plexDetailPath={detailPath}
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-1">{title}</h1>
        {mediaType === "tv" && (
          <p className="text-sm text-muted-foreground mb-2">Season {season} · Episode {episode}</p>
        )}
        {item?.description && (
          <p className="text-sm text-muted-foreground leading-relaxed mb-5 max-w-3xl">{item.description}</p>
        )}

        <div className="flex flex-wrap gap-3 mb-8">
          <Button
            variant="outline"
            className="gap-2 border-transparent bg-white text-black hover:bg-white/90 font-extrabold"
            onClick={() => toggle({
              id: tmdbLikeId,
              type: mediaType,
              title,
              poster_path: item?.imageUrl ?? null,
              backdrop_path: item?.imageUrl ?? null,
            })}
          >
            {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {inList ? "In Watchlist" : "Watchlist"}
          </Button>
        </div>

        <div className="max-w-2xl">
          <InlineDownloadPicker
            tmdbId={tmdbLikeId}
            title={title}
            posterUrl={item?.imageUrl}
            year={year}
            season={mediaType === "tv" ? season : undefined}
            episode={mediaType === "tv" ? episode : undefined}
            plexDetailPath={detailPath}
          />
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default PlexWatch;
