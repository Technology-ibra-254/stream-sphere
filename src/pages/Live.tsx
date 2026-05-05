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
type ApiCategory = { id: string; name: string };

type Channel = {
  id: string;
  name: string;
  country: string;
  countryName: string;
  flag: string;
  categories: string[];
  logo: string;
  url: string;
};

const CATEGORY_LABELS: Record<string, string> = {
  all: "All",
  kenya: "Kenya",
  news: "News",
  sports: "Sports",
  entertainment: "Entertainment",
  movies: "Movies",
  music: "Music",
  kids: "Kids",
  documentary: "Documentary",
  general: "General",
  business: "Business",
  lifestyle: "Lifestyle",
  religious: "Religious",
  education: "Education",
  series: "Series",
};

const FEATURED_CATEGORIES = [
  "all",
  "kenya",
  "news",
  "sports",
  "entertainment",
  "movies",
  "music",
  "kids",
  "documentary",
];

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
        if (data.fatal) setError("This channel is unavailable right now. Try another one.");
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl") || !isM3U8) {
      video.src = src;
      video.play().catch(() => {});
      video.onerror = () => setError("This channel is unavailable right now.");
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

const Live = () => {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [active, setActive] = useState<Channel | null>(null);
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

        // Pick first working stream per channel id
        const seen = new Set<string>();
        const merged: Channel[] = [];
        for (const s of streams) {
          if (!s.channel || !s.url) continue;
          if (seen.has(s.channel)) continue;
          if (!/^https?:\/\//i.test(s.url)) continue;
          const ch = channelMap.get(s.channel);
          if (!ch) continue;
          seen.add(s.channel);
          const cn = countryMap.get(ch.country);
          merged.push({
            id: ch.id,
            name: ch.name,
            country: ch.country,
            countryName: cn?.name || ch.country,
            flag: cn?.flag || "",
            categories: ch.categories || [],
            logo: ch.logo || "",
            url: s.url,
          });
        }

        // Sort: Kenya first, then by name
        merged.sort((a, b) => {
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

  return (
    <div className="relative min-h-screen">
      <Navbar />
      <div className="pt-20 pb-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2 mb-1">
          <Radio className="h-6 w-6 text-primary" />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">Live TV</h1>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground font-semibold mb-4">
          {loading ? "Loading channels…" : `${channels.length.toLocaleString()} free channels from around the world`}
        </p>

        {active && (
          <div className="mb-6 rounded-xl overflow-hidden border border-border bg-card shadow-xl">
            <HlsPlayer src={active.url} />
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <Tv className="h-4 w-4 text-primary shrink-0" />
                <p className="font-extrabold text-foreground truncate">{active.name}</p>
                <span className="text-[10px] uppercase font-bold text-muted-foreground border border-border rounded-full px-2 py-0.5">
                  {active.flag} {active.countryName}
                </span>
              </div>
              <button
                onClick={() => {
                  setActive(null);
                  try { localStorage.removeItem("iblix:lastLiveChannel"); } catch {}
                }}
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
