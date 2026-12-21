import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Check, Star, Play, Subtitles, Download as DownloadIcon, Loader2, ThumbsUp, Volume2, Forward } from "lucide-react";
import TitleSocial from "@/components/TitleSocial";
import Navbar from "@/components/Navbar";
import SeasonEpisodes from "@/components/SeasonEpisodes";
import BottomNav from "@/components/BottomNav";
import VideoPlayer from "@/components/VideoPlayer";
import PlexCard from "@/components/PlexCard";
import PlexCastRow from "@/components/PlexCastRow";
import { Button } from "@/components/ui/button";
import { useWatchlist, useContinueWatching } from "@/hooks/use-watchlist";
import type { PlexHDCaption, PlexHDStream } from "@/services/plexhd";
import {
  decodeDetail,
  detailPathToId,
  encodeDetail,
  usePlexDetails,
  usePlexByGenre,
  type PlexItem,
} from "@/hooks/use-plexhd";
import { plexhd } from "@/services/plexhd";
import { InlineDownloadPicker } from "@/components/InlineDownloadPicker";
import AppPromoDialog from "@/components/AppPromoDialog";
import { scrollBehavior } from "@/lib/scroll";
import { captionKey, readSubtitle, writeSubtitle } from "@/lib/subtitle-cache";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/use-subscription";
import { useDownloadPermission } from "@/hooks/use-download-permission";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLocalPrice } from "@/hooks/use-local-price";
import { toast } from "sonner";

interface Props {
  mediaType: "movie" | "tv";
}

const PlexWatchContent = ({ mediaType }: Props) => {
  const { detailPath: raw = "" } = useParams();
  const detailPath = decodeDetail(raw);
  const [params] = useSearchParams();
  const season = mediaType === "tv" ? Number(params.get("s") || "1") : 0;
  const episode = mediaType === "tv" ? Number(params.get("e") || "1") : 0;
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { role, loading: subscriptionLoading } = useSubscription();
  const [premiumOfferOpen, setPremiumOfferOpen] = useState(false);
  const [freePlaybackLimitReached, setFreePlaybackLimitReached] = useState(false);
  const startingPrice = useLocalPrice(60);
  const { requestDownload } = useDownloadPermission();
  const isPremiumUser = !!user && !subscriptionLoading && role === "premium";
  const playerKey = `${mediaType}:${detailPath}:${season}:${episode}`;
  const [playIntentKey, setPlayIntentKey] = useState("");
  const location = useLocation() as { state?: { item?: PlexItem } };
  const [item, setItem] = useState<PlexItem | null>(location.state?.item ?? null);

  // React Router reuses this component instance when the user taps another card
  // (e.g. from "Recommended For You"), so the initial useState value never re-runs.
  // Re-sync `item` (and reset per-title UI) whenever the title in the URL changes.
  useEffect(() => {
    setItem(location.state?.item ?? null);
    setTab(mediaType === "tv" ? "episodes" : "about");
    setFreePlaybackLimitReached(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailPath, season, episode, mediaType]);
  const { toggle, isInWatchlist } = useWatchlist();
  const { upsert } = useContinueWatching();

  // Subtitles state — surfaced as a tab so users can pick captions outside the player overlay.
  // Initially OFF. When a user picks/downloads a caption we fetch it, convert SRT→VTT if needed,
  // and hand the player a same-origin blob URL so the <track> actually renders (remote .srt/.vtt
  // often fail due to CORS or unsupported format).
  const [captions, setCaptions] = useState<PlexHDCaption[]>([]);
  const [selectedCaptionUrl, setSelectedCaptionUrl] = useState<string | null>(null);
  const [selectedSubtitle, setSelectedSubtitle] = useState<{ text: string; language: string } | null>(null);
  const [loadingCaptionId, setLoadingCaptionId] = useState<string | number | null>(null);
  // Map original caption id → resolved blob URL, so re-selecting a language is instant.
  const captionBlobRef = useRef<Map<string | number, string>>(new Map());
  const captionTextRef = useRef<Map<string | number, string>>(new Map());
  const [tab, setTab] = useState<"episodes" | "more" | "trailers" | "about">(
    mediaType === "tv" ? "episodes" : "about",
  );
  const tabsRef = useRef<HTMLDivElement>(null);

  // Stable callback — VideoPlayer's source-resolve effect depends on this reference,
  // so recreating it every render would cause captions to be reset (wiping our blob
  // URLs and the user's active pick back to Off). Merge in remote captions while
  // preserving any blob URLs we've already downloaded, and never touch the current
  // selection here — only the user (or a title change) changes that.
  const handleSourcesResolved = useCallback((_s: PlexHDStream[], caps: PlexHDCaption[]) => {
    setCaptions((prev) => {
      const patched = new Map(prev.map((c) => [c.id, c.url]));
      return caps.map((c) => (patched.has(c.id) ? { ...c, url: patched.get(c.id)! } : c));
    });
  }, []);

  // Convert SRT to WebVTT (browser <track> requires VTT). If already VTT, return as-is.
  const toVtt = (text: string): string => {
    const trimmed = text.replace(/^\uFEFF/, "").trimStart();
    if (/^WEBVTT/i.test(trimmed)) return text;
    // Normalise line endings, swap `,` for `.` in timestamps, prepend WEBVTT header.
    const body = text.replace(/\r+/g, "").replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
    return `WEBVTT\n\n${body}`;
  };

  // Fetch a caption, convert to VTT, cache the blob URL, and select it as the active subtitle.
  // Optionally also saves a copy to disk (Download button).
  const enableCaption = async (c: PlexHDCaption, alsoSaveToDisk = false) => {
    try {
      // Cached — reuse the previously-generated blob URL.
      const cached = captionBlobRef.current.get(c.id);
      if (cached && !alsoSaveToDisk) {
        setSelectedCaptionUrl(cached);
        setSelectedSubtitle({
          text: captionTextRef.current.get(c.id) ?? "",
          language: c.lan || "en",
        });
        return;
      }
      setLoadingCaptionId(c.id);
      const storeKey = captionKey(detailPath, c.id, season, episode);
      let vtt = await readSubtitle(storeKey);
      if (!vtt) {
        const res = await fetch(c.url);
        if (!res.ok) throw new Error("fetch failed");
        vtt = toVtt(await res.text());
        void writeSubtitle(storeKey, vtt);
      }
      captionTextRef.current.set(c.id, vtt);

      const blob = new Blob([vtt], { type: "text/vtt" });
      const blobUrl = URL.createObjectURL(blob);
      captionBlobRef.current.set(c.id, blobUrl);
      // Swap the remote URL for the blob URL inside our captions list so the player
      // can locate this caption by url and attach a working <track>.
      setCaptions((prev) => prev.map((x) => (x.id === c.id ? { ...x, url: blobUrl } : x)));
      setSelectedCaptionUrl(blobUrl);
      setSelectedSubtitle({ text: vtt, language: c.lan || "en" });
      if (alsoSaveToDisk) {
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = `${(c.lanName || c.lan || "sub").replace(/\s+/g, "_")}.vtt`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch {
      toast.error("Could not load subtitles. Please try again.");
    } finally {
      setLoadingCaptionId(null);
    }
  };

  // On title/episode change: reset subtitle selection back to Off, clear cached
  // captions, and revoke any blob URLs to avoid leaks.
  useEffect(() => {
    setSelectedCaptionUrl(null);
    setSelectedSubtitle(null);
    setCaptions([]);
    const cache = captionBlobRef.current;
    const textCache = captionTextRef.current;
    return () => {
      cache.forEach((url) => {
        try { URL.revokeObjectURL(url); } catch { /* ignore */ }
      });
      cache.clear();
      textCache.clear();
    };
  }, [detailPath, season, episode]);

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
  const subj = details?.subject;

  const tmdbLikeId = detailPathToId(detailPath);
  const title = subj?.title || item?.title || detailPath.replace(/-/g, " ");
  const description = subj?.description || item?.description;
  const year = (subj?.releaseDate || item?.releaseDate || "").slice(0, 4);
  const runtimeMin = subj?.duration
    ? Math.round(Number(subj.duration) / 60)
    : item?.duration
    ? Math.round(Number(item.duration) / 60)
    : undefined;
  const rawRating = subj?.imdbRatingValue || item?.imdbRatingValue;
  const rating = rawRating && Number(rawRating) > 0 ? Number(rawRating).toFixed(1) : null;
  const genres = (subj?.genre || item?.genre || "").split(",").map((g) => g.trim()).filter(Boolean);
  const inList = isInWatchlist(tmdbLikeId, mediaType);
  const trailerUrl = subj?.trailer?.videoAddress?.url;
  const trailerPreviewUrl = user && !authLoading && !subscriptionLoading ? trailerUrl : null;
  const freePlaybackLimitKey = user && !authLoading && !subscriptionLoading && !isPremiumUser
    ? `iblix-free-playback:${user.id}:${playerKey}`
    : undefined;
  const handleFreePlaybackLimit = useCallback(() => {
    setFreePlaybackLimitReached(true);
    setPremiumOfferOpen(true);
  }, []);

  const handlePlay = () => {
    if (authLoading || (user && subscriptionLoading)) return;
    if (!user) {
      navigate("/profile?view=signin");
      return;
    }
    if (!isPremiumUser && freePlaybackLimitReached) {
      setPremiumOfferOpen(true);
      return;
    }
    if (!isPremiumUser) setPlayIntentKey(playerKey);
    setPlayToken((t) => t + 1);
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  };

  const openDownloads = () => {
    if (!isPremiumUser) {
      setPremiumOfferOpen(true);
      return;
    }
    requestDownload(() => {
      setTab("trailers");
      requestAnimationFrame(() =>
        tabsRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" })
      );
    });
  };

  // Recommendations via first genre — paginated and accumulated for endless scroll.
  const firstGenre = useMemo(() => genres[0] || "", [genres]);
  const [recPage, setRecPage] = useState(1);
  const similarQ = usePlexByGenre(mediaType === "movie" ? 1 : 2, firstGenre, recPage);
  const [recItems, setRecItems] = useState<PlexItem[]>([]);
  useEffect(() => { setRecItems([]); setRecPage(1); }, [firstGenre, detailPath]);
  useEffect(() => {
    const page = similarQ.data;
    if (!page?.length) return;
    setRecItems((prev) => {
      const seen = new Set(prev.map((p) => p.detailPath));
      const next = page.filter((p) => p.detailPath !== detailPath && !seen.has(p.detailPath));
      return next.length ? [...prev, ...next] : prev;
    });
  }, [similarQ.data, detailPath]);
  const recSentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = recSentinelRef.current;
    if (!el || tab !== "more") return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting) && !similarQ.isFetching) {
        setRecPage((p) => p + 1);
      }
    }, { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [tab, similarQ.isFetching, recItems.length]);


  // TV: episodes for current season
  const seasons = details?.resource?.seasons || [];
  const activeSeason = seasons.find((s) => s.se === season) || seasons[0];
  const epCount = activeSeason?.maxEp || 0;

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

  const openEpisode = (s: number, e: number) => {
    navigate(`/p/watch/tv/${encodeDetail(detailPath)}?s=${s}&e=${e}`, { state: { item } });
  };

  const showDetailsTab = () => {
    setTab("about");
    tabsRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  };
  const shareVideo = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
      } else {
        const input = document.createElement("textarea");
        input.value = window.location.href;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        const copied = document.execCommand("copy");
        input.remove();
        if (!copied) throw new Error("Clipboard copy was not permitted.");
      }
      toast.success("Video link copied");
    } catch {
      toast.error("Could not copy the video link. Please copy the page URL manually.");
    }
  };

  // Compute the next episode for TV auto-advance.
  const nextEpisodeInfo = useMemo(() => {
    if (mediaType !== "tv") return null;
    if (epCount && episode < epCount) {
      return { season, episode: episode + 1, name: `Episode ${episode + 1}`, still: item?.imageUrl ?? null };
    }
    const nextSeason = seasons.find((s) => s.se === season + 1);
    if (nextSeason) {
      return { season: nextSeason.se, episode: 1, name: `Season ${nextSeason.se} premiere`, still: item?.imageUrl ?? null };
    }
    return null;
  }, [mediaType, season, episode, epCount, seasons, item?.imageUrl]);

  const handlePlayNext = useCallback(() => {
    if (!nextEpisodeInfo) return;
    openEpisode(nextEpisodeInfo.season, nextEpisodeInfo.episode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextEpisodeInfo]);

  // Play / Resume button state — the player reports live playback back up here.
  const [playToken, setPlayToken] = useState(0);
  const [playback, setPlayback] = useState({ playing: false, currentTime: 0, duration: 0 });
  useEffect(() => { setPlayToken(0); setPlayback({ playing: false, currentTime: 0, duration: 0 }); }, [detailPath, season, episode]);
  const canResume = playback.currentTime > 5 && !playback.playing;
  const watchedPct = playback.duration > 0 ? Math.min(100, (playback.currentTime / playback.duration) * 100) : 0;
  const remainingLabel = playback.duration > 0
    ? `${Math.max(0, Math.round((playback.duration - playback.currentTime) / 60))}m left`
    : "";

  const castNames = (details?.star || [])
    .map((s) => s?.name)
    .filter(Boolean)
    .slice(0, 4)
    .join(", ");
  const directorName = (details?.star || [])
    .filter((s) => /director/i.test(s?.character || ""))
    .map((s) => s?.name)
    .filter(Boolean)
    .slice(0, 2)
    .join(", ");



  return (
    <div className="relative min-h-screen bg-background">
      <AppPromoDialog />
      <Navbar />
      <Dialog open={premiumOfferOpen} onOpenChange={setPremiumOfferOpen}>
        <DialogContent className="top-[calc(min(75vw,100vh)+1rem)] z-[70] max-h-[calc(100dvh-min(75vw,100vh)-2rem)] translate-y-0 overflow-y-auto rounded-[6px] border-white/10 bg-[#181818] text-white sm:top-[calc(min(56.25vw,100vh)+1rem)] sm:max-h-[calc(100dvh-min(56.25vw,100vh)-2rem)]">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl font-black">Make every movie night yours</DialogTitle>
            <DialogDescription className="text-center text-sm leading-relaxed text-white/70">
              Enjoy every story from its opening scene to the final moment with uninterrupted streaming, downloads, and offline viewing on Premium.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-[4px] border border-white/10 bg-white/5 p-4 text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-white/60">Plans start at</p>
            <p className="mt-1 text-2xl font-black text-white">
              {startingPrice.ready ? startingPrice.display : "KES 60"} <span className="text-sm font-bold text-white/70">for 2 weeks</span>
            </p>
            <p className="mt-2 text-xs text-white/60">Or choose from our other flexible Premium packages.</p>
            <p className="mt-2 text-[10px] text-white/45">Estimated local price; your payment provider may apply its own exchange rate.</p>
          </div>
          <Button
            className="h-12 w-full rounded-[4px] font-black"
            onClick={() => { setPremiumOfferOpen(false); navigate("/premium"); }}
          >
            Explore Premium plans
          </Button>
        </DialogContent>
      </Dialog>
      <div aria-hidden="true" className="w-full aspect-[4/3] bg-black sm:aspect-video" />
      <div className="fixed inset-x-0 top-0 z-[60] w-full bg-black">
        <VideoPlayer
          key={playerKey}
          tmdbId={tmdbLikeId}
          type={mediaType}
          title={title}
          year={year}
          runtimeMinutes={runtimeMin}
          season={season}
          episode={episode}
          posterUrl={item?.imageUrl}
          plexDetailPath={detailPath}
          plexSubjectId={item?.subjectId}
          onSourcesResolved={handleSourcesResolved}
          trailerUrl={trailerPreviewUrl}
          selectedCaptionUrl={selectedCaptionUrl}
          nextEpisode={nextEpisodeInfo}
          onPlayNext={handlePlayNext}
          allowTitlePlayback={isPremiumUser || (playIntentKey === playerKey && playToken > 0)}
          freePlaybackLimitKey={freePlaybackLimitKey}
          freePlaybackLimitSeconds={300}
          onFreePlaybackLimit={handleFreePlaybackLimit}
          playToken={playToken}
          onPlaybackState={setPlayback}
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 pb-24">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        {/* Brand series/film micro-badge matching Netflix */}
        <div className="mb-1.5 flex items-center gap-1.5">
          <span className="inline-flex h-5 w-4 items-center justify-center rounded-[2px] bg-primary text-[12px] font-black leading-none text-white">
            I
          </span>
          <span className="text-[11px] font-bold uppercase tracking-[0.28em] text-muted-foreground">
            {mediaType === "tv" ? "Series" : "Film"}
          </span>
        </div>

        <h1 className="text-[26px] sm:text-4xl font-bold tracking-tight text-foreground mb-2 leading-tight">{title}</h1>

        {/* Netflix-style meta row */}
        <div className="flex items-center gap-2 text-[13px] font-semibold text-muted-foreground flex-wrap mb-4">
          {year && <span className="text-foreground/90">{year}</span>}
          <span className="rounded-[2px] bg-[#333333] px-1.5 py-0.5 text-[10.5px] font-bold text-white">
            {mediaType === "tv" ? "TV-14" : "PG-13"}
          </span>
          {mediaType === "tv" && <span className="text-foreground/90">S{season} · E{episode}</span>}
          {mediaType === "movie" && runtimeMin ? (
            <span className="text-foreground/90">
              {Math.floor(runtimeMin / 60)}h {runtimeMin % 60}m
            </span>
          ) : null}
          <span className="rounded-[2px] border border-white/30 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-foreground/90">
            HD
          </span>
          <Volume2 className="h-4 w-4 text-foreground/75" />
          <Subtitles className="h-4 w-4 text-foreground/75" />
          {rating && (
            <span className="inline-flex items-center gap-1 text-foreground/90">
              <Star className="h-3.5 w-3.5 fill-primary text-primary" /> {rating}
            </span>
          )}
        </div>

        {/* Stacked primary Netflix actions: White Play + Gray Download */}
        <div className="mb-3 space-y-2.5">
          <Button
            className="w-full h-11 gap-2 rounded-[4px] bg-white text-black hover:bg-white/85 font-bold text-[15px]"
            onClick={handlePlay}
          >
            <Play className="h-5 w-5 fill-current" />
            {!user ? "Sign in to watch" : freePlaybackLimitReached && !isPremiumUser ? "Explore Premium" : isPremiumUser && canResume ? "Resume" : isPremiumUser ? "Play" : "Play Now"}
          </Button>
          <Button
            type="button"
            className="w-full h-11 gap-2 rounded-[4px] bg-[#2a2a2a] text-white hover:bg-[#383838] font-bold text-[15px]"
            onClick={openDownloads}
          >
            <DownloadIcon className="h-4.5 w-4.5" />
            Download{mediaType === "tv" ? ` S${season}:E${episode}` : ""}
          </Button>
        </div>

        {/* Watch progress + remaining */}
        {watchedPct > 0 && (
          <div className="flex items-center gap-3 mb-4">
            <div className="h-[3px] flex-1 rounded-full bg-[#3d3d3d] overflow-hidden">
              <div className="h-full bg-primary" style={{ width: `${watchedPct}%` }} />
            </div>
            <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">
              {remainingLabel}
            </span>
          </div>
        )}

        {/* Synopsis + cast/director right below buttons like Netflix */}
        {description && (
          <p className="mt-4 mb-2.5 max-w-3xl text-[14.5px] leading-relaxed text-foreground/95">
            {description}
          </p>
        )}
        {castNames && (
          <p className="mb-1 text-[12.5px] text-muted-foreground">
            <span className="text-muted-foreground/80">Starring: </span>
            <span className="text-foreground/80">{castNames}</span>
          </p>
        )}
        {directorName && (
          <p className="mb-5 text-[12.5px] text-muted-foreground">
            <span className="text-muted-foreground/80">Director: </span>
            <span className="text-foreground/80">{directorName}</span>
          </p>
        )}

        {/* Netflix horizontal icon action bar */}
        <div className="grid grid-cols-4 max-w-md mb-6 pt-1">
          <button
            type="button"
            onClick={() => toggle({
              id: tmdbLikeId,
              type: mediaType,
              title,
              poster_path: item?.imageUrl ?? null,
              backdrop_path: item?.imageUrl ?? null,
            })}
            className="flex flex-col items-center gap-1.5 py-2 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            {inList ? <Check className="h-6 w-6 text-foreground" /> : <Plus className="h-6 w-6 text-foreground" />}
            {inList ? "My List" : "My List"}
          </button>
          <button
            type="button"
            onClick={showDetailsTab}
            className="flex flex-col items-center gap-1.5 py-2 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ThumbsUp className="h-6 w-6 text-foreground" />
            Rate
          </button>
          <button
            type="button"
            onClick={() => void shareVideo()}
            className="flex flex-col items-center gap-1.5 py-2 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Copy video link"
          >
            <Forward className="h-6 w-6 text-foreground" />
            Share
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("trailers");
              requestAnimationFrame(() =>
                tabsRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" }),
              );
            }}
            className="flex flex-col items-center gap-1.5 py-2 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <Subtitles className="h-6 w-6 text-foreground" />
            Subtitles
          </button>
        </div>

        {/* Netflix top-red-bar tabs */}
        <div ref={tabsRef} className="flex items-center gap-5 border-t border-white/15 mb-6 overflow-x-auto scrollbar-hide">
          {mediaType === "tv" && (
            <TabButton active={tab === "episodes"} onClick={() => setTab("episodes")} label="Episodes" />
          )}
          <TabButton active={tab === "more"} onClick={() => setTab("more")} label="More Like This" />
          <TabButton active={tab === "trailers"} onClick={() => setTab("trailers")} label="Downloads & More" />
          <TabButton active={tab === "about"} onClick={() => setTab("about")} label="About" />
        </div>

        {mediaType === "tv" && item?.subjectId && seasons.length > 0 && (
          <div className={tab === "episodes" ? "" : "hidden"}>
            <SeasonEpisodes
              detailPath={detailPath}
              subjectId={item.subjectId}
              tmdbId={tmdbLikeId}
              title={title}
              posterUrl={item?.imageUrl}
              seasons={seasons}
              currentSeason={season}
              currentEpisode={episode}
              onSelectEpisode={openEpisode}
            />
          </div>
        )}

        {/* Details tab — full info shown on this page instead of navigating away */}
        {tab === "about" && (
          <section className="mb-10 space-y-8">
            {genres.length > 0 && (
              <div>
                <h3 className="text-[11px] font-black uppercase tracking-widest text-primary mb-2">Genres</h3>
                <div className="flex flex-wrap gap-2">
                  {genres.map((g) => (
                    <span
                      key={g}
                      className="text-[11px] font-black uppercase tracking-widest bg-secondary text-foreground/85 rounded-[4px] px-3 py-1 border-l-2 border-primary"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Cast */}
            {details?.star && <PlexCastRow cast={details.star} />}

            {/* Likes & comments */}
            <TitleSocial detailPath={detailPath} mediaType={mediaType} title={title} />

          </section>

        )}

        {tab === "more" && (
          <section className="mb-10">
            <h3 className="mb-4 text-lg font-black tracking-tight text-foreground sm:text-xl">More Like This</h3>
            {recItems.length > 0 ? (
              <>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                  {recItems.map((r) => (
                    <PlexCard key={r.detailPath} item={r} />
                  ))}
                </div>
                <div ref={recSentinelRef} className="flex h-14 items-center justify-center">
                  {similarQ.isFetching && <Loader2 className="h-5 w-5 animate-spin text-primary" />}
                </div>
              </>
            ) : similarQ.isFetching ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <p className="py-6 text-sm text-muted-foreground">No similar titles are available right now.</p>
            )}
          </section>
        )}

        {tab === "trailers" && (
          <section className="mb-10 space-y-10">
            <div>
              <h3 className="text-lg sm:text-xl font-black text-foreground mb-2 tracking-tight">Subtitles</h3>
              <p className="text-xs text-muted-foreground mb-4">
                Subtitles start off. Tap a language to enable it, or use its download icon to save a copy.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-3xl">
                <button
                  onClick={() => {
                    setSelectedCaptionUrl(null);
                    setSelectedSubtitle(null);
                  }}
                  className={`flex items-center justify-between gap-3 rounded-[4px] p-3 text-left border transition ${
                    selectedCaptionUrl === null
                      ? "bg-primary/15 border-primary/60 text-primary"
                      : "bg-secondary hover:bg-secondary/80 border-border text-foreground"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Subtitles className="h-4 w-4" />
                    <span className="font-extrabold text-sm">Off</span>
                  </span>
                  {selectedCaptionUrl === null && <Check className="h-4 w-4" />}
                </button>
                {captions.map((c) => {
                  const cachedUrl = captionBlobRef.current.get(c.id);
                  const active = !!cachedUrl && selectedCaptionUrl === cachedUrl;
                  const loading = loadingCaptionId === c.id;
                  return (
                    <div
                      key={c.id}
                      className={`flex items-stretch rounded-[4px] overflow-hidden border transition ${
                        active ? "bg-primary/15 border-primary/60" : "bg-secondary hover:bg-secondary/80 border-border"
                      }`}
                    >
                      <button
                        onClick={() => enableCaption(c, false)}
                        disabled={loading}
                        className={`flex-1 flex items-center gap-3 p-3 text-left ${active ? "text-primary" : "text-foreground"} disabled:opacity-70`}
                      >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Subtitles className="h-4 w-4" />}
                        <span className="font-extrabold text-sm">{c.lanName || c.lan}</span>
                        {active && <Check className="h-4 w-4 ml-auto" />}
                      </button>
                      <button
                        onClick={() => enableCaption(c, true)}
                        disabled={loading}
                        className="px-3 flex items-center border-l border-border/60 text-muted-foreground hover:text-primary transition-colors disabled:opacity-70"
                        aria-label={`Download and enable ${c.lanName || c.lan} subtitles`}
                        title="Download subtitle and turn it on"
                      >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <DownloadIcon className="h-4 w-4" />}
                      </button>
                    </div>
                  );
                })}
                {captions.length === 0 && (
                  <p className="col-span-full text-sm text-muted-foreground italic py-6">
                    No subtitles available for this title yet.
                  </p>
                )}
              </div>
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-foreground mb-2 tracking-tight">
                Download {mediaType === "tv" ? `S${season} · E${episode}` : "this movie"}
              </h3>
              <p className="text-xs text-muted-foreground mb-4 max-w-2xl">
                Pick a quality below to save it for offline viewing. Higher qualities look better but use more storage.
              </p>
              <div className="max-w-2xl">
                <InlineDownloadPicker
                  tmdbId={tmdbLikeId}
                  title={title}
                  posterUrl={item?.imageUrl}
                  year={year}
                  season={mediaType === "tv" ? season : undefined}
                  episode={mediaType === "tv" ? episode : undefined}
                  plexDetailPath={detailPath}
                  plexSubjectId={item?.subjectId}
                  subtitle={selectedSubtitle ?? undefined}
                />
              </div>
            </div>
          </section>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  label: string;
}
const TabButton = ({ active, onClick, label }: TabButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    className={`relative flex items-center py-3.5 text-[13px] font-bold uppercase tracking-wide transition-colors whitespace-nowrap ${
      active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
    }`}
  >
    {active && (
      <span className="absolute inset-x-0 -top-px h-[4px] bg-primary" />
    )}
    {label}
  </button>
);

const PlexWatch = ({ mediaType }: Props) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoadingSpinner size="lg" variant="primary" />
      </div>
    );
  }

  if (!user) return <Navigate to="/profile?view=signin" replace />;

  return <PlexWatchContent mediaType={mediaType} />;
};

export default PlexWatch;
