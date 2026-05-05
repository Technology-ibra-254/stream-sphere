import { useEffect, useMemo, useRef, useState } from "react";
import Hls from "hls.js";
import { Radio, Search, Tv, X, Loader2, Youtube, Server } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";

type ApiChannel = {
  id: string;
  name: string;
  alt_names?: string[];
  country: string;
  categories: string[];
  logo: string;
};

type ApiStream = {
  channel: string | null;
  feed?: string | null;
  title?: string;
  url: string;
  quality?: string | null;
};

type ApiCountry = { code: string; name: string; flag: string };

type Source = { kind: "hls" | "youtube"; url?: string; ytChannelId?: string; label: string };

type Channel = {
  id: string;
  name: string;
  country: string;
  countryName: string;
  flag: string;
  categories: string[];
  logo: string;
  sources: Source[];
  featured?: boolean;
};

const CATEGORY_LABELS: Record<string, string> = {
  all: "All",
  kenya: "Kenya",
  sports: "Sports",
  news: "News",
  entertainment: "Entertainment",
  movies: "Movies",
  music: "Music",
  kids: "Kids",
  documentary: "Documentary",
};

const FEATURED_CATEGORIES = [
  "all",
  "kenya",
  "sports",
  "news",
  "entertainment",
  "movies",
  "music",
  "kids",
  "documentary",
];

// High-quality logo overrides for popular / Kenyan / sports channels.
const LOGO_OVERRIDES: Record<string, string> = {
  // Kenya
  "CitizenTV.ke": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/Citizen_TV_Kenya.svg/512px-Citizen_TV_Kenya.svg.png",
  "KTNHome.ke": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/KTN_Home_logo.png/320px-KTN_Home_logo.png",
  "KTNNews.ke": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/KTN_News_Kenya_logo.png/320px-KTN_News_Kenya_logo.png",
  "NTVKenya.ke": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/NTV_Kenya_2018.svg/320px-NTV_Kenya_2018.svg.png",
  "K24.ke": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/K24_TV_logo.png/320px-K24_TV_logo.png",
  "KBCChannel1.ke": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/96/KBC_Channel_1_logo.png/320px-KBC_Channel_1_logo.png",
  "TV47.ke": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/TV47_Kenya_logo.png/320px-TV47_Kenya_logo.png",
  "InooroTV.ke": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/Inooro_TV_logo.png/320px-Inooro_TV_logo.png",
  "RamogiTV.ke": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/Ramogi_TV_logo.png/320px-Ramogi_TV_logo.png",
  "EbruTVKenya.ke": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/Ebru_TV_Kenya_logo.png/320px-Ebru_TV_Kenya_logo.png",
};

// Curated list of must-have channels with Kenya channels and global football channels.
// Each item gets prepended at the top of the list. Each can have a primary HLS source and a
// YouTube live fallback (which embeds without controls).
type Curated = {
  id: string;
  name: string;
  country: string;
  categories: string[];
  logo: string;
  hls?: string;
  youtubeChannelId?: string;
};

const CURATED: Curated[] = [
  // ===== Kenya =====
  {
    id: "ke-citizen",
    name: "Citizen TV",
    country: "KE",
    categories: ["news", "entertainment", "general"],
    logo: LOGO_OVERRIDES["CitizenTV.ke"],
    hls: "https://citizentv.castr.io/5ea49827ff3b5d7b22708777/live_9b761ff063f511eca12909b8ef1524b4/index.fmp4.m3u8",
    youtubeChannelId: "UChBQgieUidXV1CmDxSdRm3g",
  },
  {
    id: "ke-ktn-home",
    name: "KTN Home",
    country: "KE",
    categories: ["entertainment", "general"],
    logo: LOGO_OVERRIDES["KTNHome.ke"],
    youtubeChannelId: "UCxwLQ-jZdlaUnk8UER3YnJA",
  },
  {
    id: "ke-ktn-news",
    name: "KTN News",
    country: "KE",
    categories: ["news"],
    logo: LOGO_OVERRIDES["KTNNews.ke"],
    youtubeChannelId: "UCKVsdeoHExltrWMuK0hOWmg",
  },
  {
    id: "ke-ntv",
    name: "NTV Kenya",
    country: "KE",
    categories: ["news", "general"],
    logo: LOGO_OVERRIDES["NTVKenya.ke"],
    youtubeChannelId: "UCqBJ47FjJcl61fmSbcadAVg",
  },
  {
    id: "ke-k24",
    name: "K24 TV",
    country: "KE",
    categories: ["news", "general"],
    logo: LOGO_OVERRIDES["K24.ke"],
    youtubeChannelId: "UCt3SE-Mvs3WwP7UW-PiFdqQ",
  },
  {
    id: "ke-kbc",
    name: "KBC Channel 1",
    country: "KE",
    categories: ["news", "general"],
    logo: LOGO_OVERRIDES["KBCChannel1.ke"],
    youtubeChannelId: "UCc7N_foXM1R7SDHbS3iackQ",
  },
  {
    id: "ke-tv47",
    name: "TV47 Kenya",
    country: "KE",
    categories: ["news", "general"],
    logo: LOGO_OVERRIDES["TV47.ke"],
    youtubeChannelId: "UC_zA9UIWE1fB-jfFk_DBSYw",
  },
  {
    id: "ke-inooro",
    name: "Inooro TV",
    country: "KE",
    categories: ["entertainment"],
    logo: LOGO_OVERRIDES["InooroTV.ke"],
    youtubeChannelId: "UCnHOnTbcTw5T4gSBgEgaPZg",
  },
  {
    id: "ke-ramogi",
    name: "Ramogi TV",
    country: "KE",
    categories: ["entertainment"],
    logo: LOGO_OVERRIDES["RamogiTV.ke"],
    hls: "https://citizentv.castr.com/5ea49827ff3b5d7b22708777/live_9b761ff063f511eca12909b8ef1524b4/index.m3u8",
  },
  {
    id: "ke-ebru",
    name: "Ebru TV Kenya",
    country: "KE",
    categories: ["entertainment", "lifestyle"],
    logo: LOGO_OVERRIDES["EbruTVKenya.ke"],
    youtubeChannelId: "UCQUvSJzs8SajNkoGV1uiUyg",
  },

  // ===== Football / Sports =====
  {
    id: "sp-bein-en",
    name: "beIN SPORTS",
    country: "QA",
    categories: ["sports"],
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/BeIN_Sports_logo_%282017%29.svg/320px-BeIN_Sports_logo_%282017%29.svg.png",
    youtubeChannelId: "UC0YatYmg5JRYzXJPxIdRd8g",
  },
  {
    id: "sp-bein-int",
    name: "beIN SPORTS Global",
    country: "QA",
    categories: ["sports"],
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/BeIN_Sports_logo_%282017%29.svg/320px-BeIN_Sports_logo_%282017%29.svg.png",
    youtubeChannelId: "UCJUCcJUeh0Cz2xyKwkw5Q1w",
  },
  {
    id: "sp-supersport",
    name: "SuperSport",
    country: "ZA",
    categories: ["sports"],
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/SuperSport_logo_2017.svg/320px-SuperSport_logo_2017.svg.png",
    youtubeChannelId: "UCgTZ0uSy3rQRWl9eJM8z4pQ",
  },
  {
    id: "sp-espnfc",
    name: "ESPN FC",
    country: "US",
    categories: ["sports"],
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/320px-ESPN_wordmark.svg.png",
    youtubeChannelId: "UCmEf7l4ah7M2NnqziBNVa-w",
  },
  {
    id: "sp-cbssports",
    name: "CBS Sports Golazo",
    country: "US",
    categories: ["sports"],
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/CBS_Sports_Golazo_Network_Logo.png/320px-CBS_Sports_Golazo_Network_Logo.png",
    youtubeChannelId: "UCDdvIuB1d_OdSf7tBLN9b1A",
  },
  {
    id: "sp-skysports",
    name: "Sky Sports Football",
    country: "GB",
    categories: ["sports"],
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Sky_Sports_Football_logo.svg/320px-Sky_Sports_Football_logo.svg.png",
    youtubeChannelId: "UCH6OawyZpvDH6m9SqZpaSng",
  },
  {
    id: "sp-uefa",
    name: "UEFA TV",
    country: "EU",
    categories: ["sports"],
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/UEFA_logo_%282021%29.svg/320px-UEFA_logo_%282021%29.svg.png",
    youtubeChannelId: "UCDtZkdpOdaErWLeneUdr0bA",
  },
  {
    id: "sp-fifa",
    name: "FIFA+ World Football",
    country: "INT",
    categories: ["sports"],
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/FIFA_logo_without_slogan.svg/320px-FIFA_logo_without_slogan.svg.png",
    youtubeChannelId: "UCpcTrCXblq78GZrTUTLWeBw",
  },
  {
    id: "sp-laliga",
    name: "LALIGA",
    country: "ES",
    categories: ["sports"],
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/LaLiga_logo_2023.svg/320px-LaLiga_logo_2023.svg.png",
    youtubeChannelId: "UCTv-XvfzLX3i4IGWAm4sbmA",
  },
  {
    id: "sp-bundesliga",
    name: "Bundesliga",
    country: "DE",
    categories: ["sports"],
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/Bundesliga_logo_%282017%29.svg/320px-Bundesliga_logo_%282017%29.svg.png",
    youtubeChannelId: "UCkQDlVxvldjZ72IyMW4iQRA",
  },
  {
    id: "sp-seriea",
    name: "Serie A",
    country: "IT",
    categories: ["sports"],
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Serie_A_logo_2022.svg/320px-Serie_A_logo_2022.svg.png",
    youtubeChannelId: "UCp9_5q_PZIPdHmRQw-2pSEg",
  },
  {
    id: "sp-ligue1",
    name: "Ligue 1",
    country: "FR",
    categories: ["sports"],
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Ligue_1_Uber_Eats_logo.svg/320px-Ligue_1_Uber_Eats_logo.svg.png",
    youtubeChannelId: "UCbWcXB0PoqOsAvAdfzWMf0w",
  },
  {
    id: "sp-cafonline",
    name: "CAF TV (Africa)",
    country: "INT",
    categories: ["sports"],
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Confederation_of_African_Football_logo.svg/320px-Confederation_of_African_Football_logo.svg.png",
    youtubeChannelId: "UCc8MSfM2lFM-_3xjZoEKHJw",
  },
];

const ytLiveEmbed = (channelId: string) =>
  `https://www.youtube.com/embed/live_stream?channel=${channelId}&autoplay=1&mute=0&controls=0&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3&disablekb=1`;

const HlsPlayer = ({ src }: { src: string }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    setError(null);

    let hls: Hls | null = null;
    const isM3U8 = /\.m3u8(\?|$)/i.test(src);

    if (isM3U8 && Hls.isSupported()) {
      hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) setError("This source is unavailable. Try another server.");
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl") || !isM3U8) {
      video.src = src;
      video.play().catch(() => {});
      video.onerror = () => setError("This source is unavailable. Try another server.");
    } else {
      setError("Your browser cannot play this stream.");
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [src]);

  return (
    <div className="relative w-full aspect-video bg-black">
      <video ref={videoRef} controls playsInline autoPlay className="w-full h-full bg-black" />
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 text-sm font-bold text-white px-4 text-center">
          {error}
        </div>
      )}
    </div>
  );
};

const YouTubeEmbed = ({ channelId }: { channelId: string }) => (
  // Wrap in a positioned shell that masks the bottom YouTube watermark/title bar.
  <div className="relative w-full aspect-video bg-black overflow-hidden">
    <iframe
      title="Live channel"
      src={ytLiveEmbed(channelId)}
      className="absolute inset-0 w-full h-full"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      frameBorder={0}
    />
    {/* Mask top-right "Watch on YouTube" badge */}
    <div className="pointer-events-none absolute top-0 right-0 h-12 w-40 bg-black" />
    {/* Mask bottom title bar so YouTube chrome is hidden */}
    <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-14 bg-black" />
  </div>
);

const Live = () => {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [active, setActive] = useState<Channel | null>(null);
  const [activeSourceIdx, setActiveSourceIdx] = useState(0);
  const [category, setCategory] = useState("all");
  const [country, setCountry] = useState("ALL");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(60);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const [streamsRes, channelsRes, countriesRes] = await Promise.all([
          fetch("https://iptv-org.github.io/api/streams.json"),
          fetch("https://iptv-org.github.io/api/channels.json"),
          fetch("https://iptv-org.github.io/api/countries.json"),
        ]);
        const [streams, chs, countries]: [ApiStream[], ApiChannel[], ApiCountry[]] =
          await Promise.all([streamsRes.json(), channelsRes.json(), countriesRes.json()]);

        const countryMap = new Map(countries.map((c) => [c.code, c]));
        const channelMap = new Map(chs.map((c) => [c.id, c]));

        const seen = new Set<string>();
        const merged: Channel[] = [];

        // 1) Curated featured first (Kenya + Football)
        for (const c of CURATED) {
          const cn = countryMap.get(c.country);
          const sources: Source[] = [];
          if (c.hls) sources.push({ kind: "hls", url: c.hls, label: "iBlix 1" });
          if (c.youtubeChannelId)
            sources.push({ kind: "youtube", ytChannelId: c.youtubeChannelId, label: c.hls ? "YouTube" : "iBlix Live" });
          if (sources.length === 0) continue;
          merged.push({
            id: c.id,
            name: c.name,
            country: c.country,
            countryName: cn?.name || c.country,
            flag: cn?.flag || "🌍",
            categories: c.categories,
            logo: c.logo,
            sources,
            featured: true,
          });
        }

        // 2) iptv-org global catalog
        for (const s of streams) {
          if (!s.channel || !s.url) continue;
          if (seen.has(s.channel)) continue;
          if (!/^https?:\/\//i.test(s.url)) continue;
          const ch = channelMap.get(s.channel);
          if (!ch) continue;
          // skip if already in curated by name
          if (merged.some((m) => m.featured && m.name.toLowerCase() === ch.name.toLowerCase())) continue;
          seen.add(s.channel);
          const cn = countryMap.get(ch.country);
          merged.push({
            id: ch.id,
            name: ch.name,
            country: ch.country,
            countryName: cn?.name || ch.country,
            flag: cn?.flag || "",
            categories: ch.categories || [],
            logo: LOGO_OVERRIDES[ch.id] || ch.logo || "",
            sources: [{ kind: "hls", url: s.url, label: "iBlix 1" }],
          });
        }

        // Sort: featured first, then Kenya, then by name
        merged.sort((a, b) => {
          if (a.featured && !b.featured) return -1;
          if (!a.featured && b.featured) return 1;
          if (a.country === "KE" && b.country !== "KE") return -1;
          if (b.country === "KE" && a.country !== "KE") return 1;
          return a.name.localeCompare(b.name);
        });

        if (!cancelled) {
          setChannels(merged);
          try {
            const savedId = localStorage.getItem("iblix:lastLiveChannel");
            if (savedId) {
              const found = merged.find((c) => c.id === savedId);
              if (found) setActive(found);
            }
          } catch {}
        }
      } catch (e) {
        if (!cancelled) setLoadError("Unable to load channels. Check your connection and try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const countries = useMemo(() => {
    const map = new Map<string, { code: string; name: string; flag: string; count: number }>();
    for (const c of channels) {
      const e = map.get(c.country);
      if (e) e.count++;
      else map.set(c.country, { code: c.country, name: c.countryName, flag: c.flag, count: 1 });
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [channels]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return channels.filter((c) => {
      if (country !== "ALL" && c.country !== country) return false;
      if (category !== "all") {
        if (category === "kenya") {
          if (c.country !== "KE") return false;
        } else if (!c.categories.includes(category)) return false;
      }
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [channels, category, country, query]);

  useEffect(() => {
    setVisible(60);
  }, [category, country, query]);

  const currentSource = active?.sources[activeSourceIdx];

  return (
    <div className="relative min-h-screen">
      <Navbar />
      <div className="pt-20 pb-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2 mb-1">
          <Radio className="h-6 w-6 text-primary" />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">Live TV</h1>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground font-semibold mb-4">
          {loading ? "Loading channels…" : `${channels.length.toLocaleString()} free channels with Kenyan & football coverage`}
        </p>

        {active && currentSource && (
          <div className="mb-6 rounded-xl overflow-hidden border border-border bg-card shadow-xl">
            {currentSource.kind === "youtube" && currentSource.ytChannelId ? (
              <YouTubeEmbed channelId={currentSource.ytChannelId} />
            ) : (
              <HlsPlayer src={currentSource.url!} />
            )}
            <div className="flex items-center justify-between gap-3 px-4 py-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                {active.logo ? (
                  <img src={active.logo} alt={active.name} className="h-6 w-auto object-contain" />
                ) : (
                  <Tv className="h-4 w-4 text-primary shrink-0" />
                )}
                <p className="font-extrabold text-foreground truncate">{active.name}</p>
                <span className="text-[10px] uppercase font-bold text-muted-foreground border border-border rounded-full px-2 py-0.5">
                  {active.flag} {active.countryName}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {active.sources.length > 1 && (
                  <div className="flex items-center gap-1 bg-muted rounded-full p-1">
                    {active.sources.map((s, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveSourceIdx(i)}
                        className={`flex items-center gap-1 text-[11px] font-extrabold rounded-full px-3 py-1 transition-colors ${
                          activeSourceIdx === i
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {s.kind === "youtube" ? <Youtube className="h-3 w-3" /> : <Server className="h-3 w-3" />}
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  onClick={() => {
                    setActive(null);
                    setActiveSourceIdx(0);
                    try { localStorage.removeItem("iblix:lastLiveChannel"); } catch {}
                  }}
                  aria-label="Close player"
                  className="flex items-center gap-1 text-xs font-extrabold text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" /> Close
                </button>
              </div>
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

        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-3 mb-2">
          {FEATURED_CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`flex-shrink-0 rounded-full px-4 py-1.5 text-xs font-extrabold transition-colors ${
                category === c
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {CATEGORY_LABELS[c] || c}
            </button>
          ))}
        </div>

        {countries.length > 0 && (
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-3 mb-4">
            <button
              onClick={() => setCountry("ALL")}
              className={`flex-shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold transition-colors ${
                country === "ALL"
                  ? "bg-foreground text-background"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              🌍 All countries
            </button>
            {countries.slice(0, 80).map((c) => (
              <button
                key={c.code}
                onClick={() => setCountry(c.code)}
                className={`flex-shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                  country === c.code
                    ? "bg-foreground text-background"
                    : "bg-card border border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {c.flag} {c.name} ({c.count})
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : loadError ? (
          <p className="text-sm text-destructive text-center py-10 font-semibold">{loadError}</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-10 font-semibold">
            No channels match your filters.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
              {filtered.slice(0, visible).map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => {
                    setActive(ch);
                    setActiveSourceIdx(0);
                    try { localStorage.setItem("iblix:lastLiveChannel", ch.id); } catch {}
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="group relative rounded-xl overflow-hidden bg-card border border-border hover:border-primary/60 transition-all aspect-[4/3] flex flex-col items-center justify-center p-3 text-center"
                >
                  {ch.logo ? (
                    <img
                      src={ch.logo}
                      alt={ch.name}
                      loading="lazy"
                      className="h-12 w-auto max-w-[80%] object-contain mb-2 group-hover:scale-105 transition-transform"
                      onError={(e) => ((e.currentTarget.style.visibility = "hidden"))}
                    />
                  ) : (
                    <Tv className="h-10 w-10 text-muted-foreground mb-2" />
                  )}
                  <p className="text-xs font-extrabold text-foreground line-clamp-2">{ch.name}</p>
                  <span className="mt-1 text-[10px] font-bold text-muted-foreground uppercase">
                    {ch.flag} {ch.country}
                  </span>
                  {ch.featured && (
                    <span className="absolute top-1.5 left-1.5 text-[8px] font-extrabold bg-primary text-primary-foreground rounded-full px-1.5 py-0.5">
                      HD
                    </span>
                  )}
                  <span className="absolute top-1.5 right-1.5 text-[9px] font-extrabold bg-red-600 text-white rounded-full px-1.5 py-0.5">
                    LIVE
                  </span>
                </button>
              ))}
            </div>
            {visible < filtered.length && (
              <div className="flex justify-center mt-6">
                <button
                  onClick={() => setVisible((v) => v + 60)}
                  className="rounded-full px-6 py-2 text-sm font-extrabold bg-primary text-primary-foreground hover:opacity-90"
                >
                  Load more ({filtered.length - visible} left)
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default Live;
