import { useEffect, useMemo, useRef, useState } from "react";
import Hls from "hls.js";
import { Radio, Search, Tv, X } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";

type Channel = {
  id: string;
  name: string;
  category: string;
  country: string;
  logo: string;
  url: string;
};

// Public IPTV streams (sourced from iptv-org/iptv).
const CHANNELS: Channel[] = [
  // Kenya
  { id: "citizen", name: "Citizen TV", category: "Kenya", country: "KE",
    logo: "https://upload.wikimedia.org/wikipedia/en/4/41/Citizen_TV_Kenya_logo.png",
    url: "https://077ac562ab2c.streamlock.net/live2/smil:citizen.smil/playlist.m3u8" },
  { id: "ktn-home", name: "KTN Home", category: "Kenya", country: "KE",
    logo: "https://upload.wikimedia.org/wikipedia/en/3/3e/KTN_Home_logo.png",
    url: "https://stream.standardmedia.co.ke/live/ktnhome.stream/playlist.m3u8" },
  { id: "ktn-news", name: "KTN News", category: "Kenya", country: "KE",
    logo: "https://upload.wikimedia.org/wikipedia/en/4/47/KTN_News_logo.png",
    url: "https://stream.standardmedia.co.ke/live/ktnnews.stream/playlist.m3u8" },
  { id: "ntv-ke", name: "NTV Kenya", category: "Kenya", country: "KE",
    logo: "https://upload.wikimedia.org/wikipedia/en/5/56/NTV_Kenya_logo.png",
    url: "https://ntvkenya.streamak.net/ntvkenya/ntvkenya.stream/playlist.m3u8" },
  { id: "kbc", name: "KBC Channel 1", category: "Kenya", country: "KE",
    logo: "https://upload.wikimedia.org/wikipedia/en/1/1c/KBC_Channel_1.png",
    url: "https://kbc-live.akamaized.net/hls/live/2008766/kbc/index.m3u8" },

  // News (Global)
  { id: "aljazeera", name: "Al Jazeera English", category: "News", country: "QA",
    logo: "https://upload.wikimedia.org/wikipedia/en/f/f2/Aljazeera_eng.png",
    url: "https://live-hls-web-aje.getaj.net/AJE/index.m3u8" },
  { id: "aljazeera-ar", name: "Al Jazeera Arabic", category: "News", country: "QA",
    logo: "https://upload.wikimedia.org/wikipedia/en/f/f2/Aljazeera_eng.png",
    url: "https://live-hls-web-aja.getaj.net/AJA/index.m3u8" },
  { id: "dw", name: "DW English", category: "News", country: "DE",
    logo: "https://upload.wikimedia.org/wikipedia/commons/2/2b/Deutsche_Welle_symbol_2012.svg",
    url: "https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8" },
  { id: "france24", name: "France 24 English", category: "News", country: "FR",
    logo: "https://upload.wikimedia.org/wikipedia/commons/8/89/FRANCE_24_logo.png",
    url: "https://static.france24.com/live/F24_EN_LO_HLS/live_web.m3u8" },
  { id: "skynews", name: "Sky News", category: "News", country: "UK",
    logo: "https://upload.wikimedia.org/wikipedia/en/1/19/Sky_News_logo_2020.svg",
    url: "https://skynews2-plutolive-vo.akamaized.net/cdnAkamaiLive_201/Live_1/index.m3u8" },
  { id: "abcnews", name: "ABC News Live", category: "News", country: "US",
    logo: "https://upload.wikimedia.org/wikipedia/commons/8/87/ABC_News_logo_2021.svg",
    url: "https://content.uplynk.com/channel/3324f2467c414329b3b0cc5cd987b6be.m3u8" },
  { id: "nhk", name: "NHK World Japan", category: "News", country: "JP",
    logo: "https://upload.wikimedia.org/wikipedia/commons/5/52/NHK_logo_2020.svg",
    url: "https://nhkwlive-ojp.akamaized.net/hls/live/2003459/nhkwlive-ojp-en/index.m3u8" },
  { id: "rt", name: "RT News", category: "News", country: "RU",
    logo: "https://upload.wikimedia.org/wikipedia/commons/7/74/Russia-today-logo.svg",
    url: "https://rt-glb.rttv.com/live/rtnews/playlist.m3u8" },
  { id: "trt-world", name: "TRT World", category: "News", country: "TR",
    logo: "https://upload.wikimedia.org/wikipedia/commons/4/40/TRT_World_logo.png",
    url: "https://tv-trtworld.medya.trt.com.tr/master.m3u8" },
  { id: "cna", name: "CNA (Channel News Asia)", category: "News", country: "SG",
    logo: "https://upload.wikimedia.org/wikipedia/commons/6/6c/CNA_logo.svg",
    url: "https://d2e1asnsl7br7b.cloudfront.net/7782e205e72f43aeb4a48ec97f66ebbe/index_5.m3u8" },

  // Sports
  { id: "redbull-tv", name: "Red Bull TV", category: "Sports", country: "AT",
    logo: "https://upload.wikimedia.org/wikipedia/commons/c/c4/Red_Bull.svg",
    url: "https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8" },
  { id: "fubo-sports", name: "Fubo Sports Network", category: "Sports", country: "US",
    logo: "https://upload.wikimedia.org/wikipedia/commons/5/56/Fubo_TV_Logo.svg",
    url: "https://service-stitcher.clusters.pluto.tv/v1/stitch/embed/hls/channel/5e0e30be4cdb5ad8fce1b934/master.m3u8?deviceType=web&deviceMake=Chrome&deviceModel=web&appName=web&appVersion=1.0.0&deviceVersion=1.0&deviceId=web&deviceDNT=0" },
  { id: "stadium", name: "Stadium", category: "Sports", country: "US",
    logo: "https://upload.wikimedia.org/wikipedia/commons/4/4c/Stadium_logo.svg",
    url: "https://stadiumlive-amg00802-amagi.amagi.tv/playlist.m3u8" },
  { id: "sport-tv-pluto", name: "Pluto Sports", category: "Sports", country: "US",
    logo: "https://upload.wikimedia.org/wikipedia/commons/9/97/Pluto_TV_2020_logo.svg",
    url: "https://service-stitcher.clusters.pluto.tv/v1/stitch/embed/hls/channel/5ca673f59ba9f00007729c97/master.m3u8?deviceType=web" },

  // Entertainment / Movies
  { id: "mtv-pluto", name: "MTV Pluto", category: "Entertainment", country: "US",
    logo: "https://upload.wikimedia.org/wikipedia/commons/0/03/MTV-2021.svg",
    url: "https://service-stitcher.clusters.pluto.tv/v1/stitch/embed/hls/channel/5ca6770a0b6d8800073b8eaf/master.m3u8?deviceType=web" },
  { id: "comedy-central", name: "Comedy Central Pluto", category: "Entertainment", country: "US",
    logo: "https://upload.wikimedia.org/wikipedia/commons/a/aa/Comedy_Central_2018.svg",
    url: "https://service-stitcher.clusters.pluto.tv/v1/stitch/embed/hls/channel/5ca6770a0b6d8800073b8eb1/master.m3u8?deviceType=web" },
  { id: "movies-plus", name: "Movies+", category: "Movies", country: "US",
    logo: "https://upload.wikimedia.org/wikipedia/commons/9/97/Pluto_TV_2020_logo.svg",
    url: "https://service-stitcher.clusters.pluto.tv/v1/stitch/embed/hls/channel/5ca6770a0b6d8800073b8ea1/master.m3u8?deviceType=web" },

  // Music
  { id: "trace-urban", name: "Trace Urban", category: "Music", country: "FR",
    logo: "https://upload.wikimedia.org/wikipedia/en/9/93/Trace_Urban_logo.svg",
    url: "https://lightning-traceurban-samsungau.amagi.tv/playlist.m3u8" },
  { id: "kiss-tv", name: "Kiss TV", category: "Music", country: "RO",
    logo: "https://upload.wikimedia.org/wikipedia/en/9/9c/Kiss_TV.png",
    url: "https://stream.kisstv.eu/live/kisstv/index.m3u8" },
];

const CATEGORIES = ["All", "Kenya", "News", "Sports", "Entertainment", "Movies", "Music"];

const HlsPlayer = ({ src }: { src: string }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    setError(null);

    let hls: Hls | null = null;
    if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) setError("This channel is unavailable right now.");
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
      video.play().catch(() => {});
    } else {
      setError("Your browser cannot play this stream.");
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [src]);

  return (
    <div className="relative w-full aspect-video bg-black">
      <video
        ref={videoRef}
        controls
        playsInline
        autoPlay
        className="w-full h-full bg-black"
      />
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 text-sm font-bold text-white px-4 text-center">
          {error}
        </div>
      )}
    </div>
  );
};

const Live = () => {
  const [active, setActive] = useState<Channel | null>(null);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return CHANNELS.filter((c) => {
      const matchCat = category === "All" || c.category === category;
      const matchQ = !query || c.name.toLowerCase().includes(query.toLowerCase());
      return matchCat && matchQ;
    });
  }, [category, query]);

  return (
    <div className="relative min-h-screen">
      <Navbar />
      <div className="pt-20 pb-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2 mb-4">
          <Radio className="h-6 w-6 text-primary" />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">Live TV</h1>
        </div>

        {active && (
          <div className="mb-6 rounded-xl overflow-hidden border border-border bg-card shadow-xl">
            <HlsPlayer src={active.url} />
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <Tv className="h-4 w-4 text-primary shrink-0" />
                <p className="font-extrabold text-foreground truncate">{active.name}</p>
                <span className="text-[10px] uppercase font-bold text-muted-foreground border border-border rounded-full px-2 py-0.5">
                  {active.category}
                </span>
              </div>
              <button
                onClick={() => setActive(null)}
                aria-label="Close player"
                className="flex items-center gap-1 text-xs font-extrabold text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" /> Close
              </button>
            </div>
          </div>
        )}

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search channels"
            className="w-full pl-9 pr-3 py-2 rounded-full bg-card border border-border text-sm font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-3 mb-4">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`flex-shrink-0 rounded-full px-4 py-1.5 text-xs font-extrabold transition-colors ${
                category === c
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-10 font-semibold">
            No channels match your search.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {filtered.map((ch) => (
              <button
                key={ch.id}
                onClick={() => {
                  setActive(ch);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="group relative rounded-xl overflow-hidden bg-card border border-border hover:border-primary/60 transition-all aspect-[4/3] flex flex-col items-center justify-center p-3 text-center"
              >
                <img
                  src={ch.logo}
                  alt={ch.name}
                  loading="lazy"
                  className="h-12 w-auto object-contain mb-2 group-hover:scale-105 transition-transform"
                  onError={(e) => ((e.currentTarget.style.visibility = "hidden"))}
                />
                <p className="text-xs font-extrabold text-foreground line-clamp-2">{ch.name}</p>
                <span className="mt-1 text-[10px] font-bold text-muted-foreground uppercase">{ch.category}</span>
                <span className="absolute top-1.5 right-1.5 text-[9px] font-extrabold bg-red-600 text-white rounded-full px-1.5 py-0.5">
                  LIVE
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default Live;
