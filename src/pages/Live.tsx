import { useEffect, useMemo, useRef, useState } from "react";
import Hls from "hls.js";
import { Radio, Search, Tv, X, Loader2, Youtube, Server, Menu, Filter } from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";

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
  general: "General",
  lifestyle: "Lifestyle",
  business: "Business",
  education: "Education",
  religious: "Religious",
  culture: "Culture",
  legislative: "Politics",
  outdoor: "Outdoor",
  travel: "Travel",
  weather: "Weather",
  science: "Science",
  classic: "Classic",
  series: "Series",
  cooking: "Cooking",
  comedy: "Comedy",
  family: "Family",
  auto: "Auto",
  animation: "Animation",
  shop: "Shop",
  xxx: "Adult",
};

const FEATURED_CATEGORIES = [
  "all", "kenya", "sports", "news", "entertainment", "movies", "music", "kids", "documentary",
];

const COUNTRY_FLAGS: Record<string, string> = {
  KE: "🇰🇪", US: "🇺🇸", GB: "🇬🇧", IN: "🇮🇳", FR: "🇫🇷", DE: "🇩🇪", IT: "🇮🇹",
  ES: "🇪🇸", BR: "🇧🇷", MX: "🇲🇽", CA: "🇨🇦", JP: "🇯🇵", KR: "🇰🇷", CN: "🇨🇳",
  RU: "🇷🇺", TR: "🇹🇷", SA: "🇸🇦", AE: "🇦🇪", EG: "🇪🇬", ZA: "🇿🇦", NG: "🇳🇬",
  TZ: "🇹🇿", UG: "🇺🇬", QA: "🇶🇦", AU: "🇦🇺", PT: "🇵🇹", NL: "🇳🇱", SE: "🇸🇪",
  NO: "🇳🇴", DK: "🇩🇰", PL: "🇵🇱", AR: "🇦🇷", ID: "🇮🇩", PH: "🇵🇭", TH: "🇹🇭",
  VN: "🇻🇳", PK: "🇵🇰", BD: "🇧🇩", GR: "🇬🇷",
};

const COUNTRY_NAMES: Record<string, string> = {
  KE: "Kenya", US: "United States", GB: "United Kingdom", IN: "India", FR: "France",
  DE: "Germany", IT: "Italy", ES: "Spain", BR: "Brazil", MX: "Mexico", CA: "Canada",
  JP: "Japan", KR: "South Korea", CN: "China", RU: "Russia", TR: "Turkey", SA: "Saudi Arabia",
  AE: "UAE", EG: "Egypt", ZA: "South Africa", NG: "Nigeria", TZ: "Tanzania", UG: "Uganda",
  QA: "Qatar", AU: "Australia", PT: "Portugal", NL: "Netherlands", SE: "Sweden",
  NO: "Norway", DK: "Denmark", PL: "Poland", AR: "Argentina", ID: "Indonesia",
  PH: "Philippines", TH: "Thailand", VN: "Vietnam", PK: "Pakistan", BD: "Bangladesh", GR: "Greece",
};

const LOGO_OVERRIDES: Record<string, string> = {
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
  { id: "ke-citizen", name: "Citizen TV", country: "KE", categories: ["news","entertainment","general"], logo: LOGO_OVERRIDES["CitizenTV.ke"], youtubeChannelId: "UChBQgieUidXV1CmDxSdRm3g" },
  { id: "ke-ktn-home", name: "KTN Home", country: "KE", categories: ["entertainment","general"], logo: LOGO_OVERRIDES["KTNHome.ke"], youtubeChannelId: "UCxwLQ-jZdlaUnk8UER3YnJA" },
  { id: "ke-ktn-news", name: "KTN News", country: "KE", categories: ["news"], logo: LOGO_OVERRIDES["KTNNews.ke"], youtubeChannelId: "UCKVsdeoHExltrWMuK0hOWmg" },
  { id: "ke-ntv", name: "NTV Kenya", country: "KE", categories: ["news","general"], logo: LOGO_OVERRIDES["NTVKenya.ke"], youtubeChannelId: "UCqBJ47FjJcl61fmSbcadAVg" },
  { id: "ke-k24", name: "K24 TV", country: "KE", categories: ["news","general"], logo: LOGO_OVERRIDES["K24.ke"], youtubeChannelId: "UCt3SE-Mvs3WwP7UW-PiFdqQ" },
  { id: "ke-kbc", name: "KBC Channel 1", country: "KE", categories: ["news","general"], logo: LOGO_OVERRIDES["KBCChannel1.ke"], youtubeChannelId: "UCc7N_foXM1R7SDHbS3iackQ" },
  { id: "ke-tv47", name: "TV47 Kenya", country: "KE", categories: ["news","general"], logo: LOGO_OVERRIDES["TV47.ke"], youtubeChannelId: "UC_zA9UIWE1fB-jfFk_DBSYw" },
  { id: "ke-inooro", name: "Inooro TV", country: "KE", categories: ["entertainment"], logo: LOGO_OVERRIDES["InooroTV.ke"], youtubeChannelId: "UCnHOnTbcTw5T4gSBgEgaPZg" },
  { id: "ke-ramogi", name: "Ramogi TV", country: "KE", categories: ["entertainment"], logo: LOGO_OVERRIDES["RamogiTV.ke"] },
  { id: "ke-ebru", name: "Ebru TV Kenya", country: "KE", categories: ["entertainment","lifestyle"], logo: LOGO_OVERRIDES["EbruTVKenya.ke"], youtubeChannelId: "UCQUvSJzs8SajNkoGV1uiUyg" },
  { id: "ke-switch", name: "Switch TV", country: "KE", categories: ["entertainment","lifestyle"], logo: "https://yt3.googleusercontent.com/ytc/AIdro_lYi4Iz0NJK5p3iJ4nqgD6yLN5gqBwQ0=s176-c-k-c0x00ffffff-no-rj", youtubeChannelId: "UCwZbu_R4-3jNL34uZ6vBKkQ" },
  { id: "ke-ftv", name: "Family TV", country: "KE", categories: ["religious","entertainment"], logo: "https://yt3.googleusercontent.com/ytc/AIdro_lFamilyTV=s176-c-k-c0x00ffffff-no-rj", youtubeChannelId: "UC9qRZBaaPxiWTXJjOJ6JRGw" },
  { id: "sp-bein-en", name: "beIN SPORTS", country: "QA", categories: ["sports"], logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/BeIN_Sports_logo_%282017%29.svg/320px-BeIN_Sports_logo_%282017%29.svg.png", youtubeChannelId: "UC0YatYmg5JRYzXJPxIdRd8g" },
  { id: "sp-supersport", name: "SuperSport", country: "ZA", categories: ["sports"], logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/SuperSport_logo_2017.svg/320px-SuperSport_logo_2017.svg.png", youtubeChannelId: "UCgTZ0uSy3rQRWl9eJM8z4pQ" },
  { id: "sp-espnfc", name: "ESPN FC", country: "US", categories: ["sports"], logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/320px-ESPN_wordmark.svg.png", youtubeChannelId: "UCmEf7l4ah7M2NnqziBNVa-w" },
  { id: "sp-skysports", name: "Sky Sports Football", country: "GB", categories: ["sports"], logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Sky_Sports_Football_logo.svg/320px-Sky_Sports_Football_logo.svg.png", youtubeChannelId: "UCH6OawyZpvDH6m9SqZpaSng" },
  { id: "sp-uefa", name: "UEFA TV", country: "EU", categories: ["sports"], logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/UEFA_logo_%282021%29.svg/320px-UEFA_logo_%282021%29.svg.png", youtubeChannelId: "UCDtZkdpOdaErWLeneUdr0bA" },
  { id: "sp-fifa", name: "FIFA+", country: "INT", categories: ["sports"], logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/FIFA_logo_without_slogan.svg/320px-FIFA_logo_without_slogan.svg.png", youtubeChannelId: "UCpcTrCXblq78GZrTUTLWeBw" },
  { id: "sp-laliga", name: "LALIGA", country: "ES", categories: ["sports"], logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/LaLiga_logo_2023.svg/320px-LaLiga_logo_2023.svg.png", youtubeChannelId: "UCTv-XvfzLX3i4IGWAm4sbmA" },
  { id: "sp-bundesliga", name: "Bundesliga", country: "DE", categories: ["sports"], logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/Bundesliga_logo_%282017%29.svg/320px-Bundesliga_logo_%282017%29.svg.png", youtubeChannelId: "UCkQDlVxvldjZ72IyMW4iQRA" },
  { id: "sp-ligue1", name: "Ligue 1", country: "FR", categories: ["sports"], logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Ligue_1_Uber_Eats_logo.svg/320px-Ligue_1_Uber_Eats_logo.svg.png", youtubeChannelId: "UCbWcXB0PoqOsAvAdfzWMf0w" },
];

// ===== Logo cache =====
const LOGO_CACHE_KEY = "iblix:logoCache:v1";
const loadLogoCache = (): Record<string, string> => {
  try { return JSON.parse(localStorage.getItem(LOGO_CACHE_KEY) || "{}"); } catch { return {}; }
};
const saveLogoCache = (cache: Record<string, string>) => {
  try { localStorage.setItem(LOGO_CACHE_KEY, JSON.stringify(cache)); } catch {}
};
const clearbitFallback = (name: string) => {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "");
  return `https://logo.clearbit.com/${slug}.com`;
};

// ===== M3U parser =====
const parseM3U = (text: string): Channel[] => {
  const lines = text.split(/\r?\n/);
  const out: Channel[] = [];
  const seenIds = new Set<string>();
  let pending: Partial<Channel> & { extId?: string } | null = null;

  const attr = (line: string, key: string): string => {
    const m = new RegExp(`${key}="([^"]*)"`).exec(line);
    return m ? m[1] : "";
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith("#EXTINF")) {
      const tvgId = attr(line, "tvg-id");
      const tvgLogo = attr(line, "tvg-logo");
      const groupTitle = attr(line, "group-title");
      const tvgCountry = attr(line, "tvg-country");
      const commaIdx = line.lastIndexOf(",");
      const name = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : "Unknown";
      const country = (tvgCountry || (tvgId.split(".")[1] || "").toUpperCase() || "").toUpperCase();
      pending = {
        extId: tvgId || name,
        name,
        country,
        countryName: COUNTRY_NAMES[country] || country || "Global",
        flag: COUNTRY_FLAGS[country] || "🌍",
        categories: groupTitle ? groupTitle.toLowerCase().split(/[;,]/).map((s) => s.trim()).filter(Boolean) : [],
        logo: LOGO_OVERRIDES[tvgId] || tvgLogo || "",
      };
    } else if (line && !line.startsWith("#") && pending) {
      const id = pending.extId || pending.name!;
      if (!seenIds.has(id) && /^https?:\/\//i.test(line)) {
        seenIds.add(id);
        out.push({
          id,
          name: pending.name!,
          country: pending.country!,
          countryName: pending.countryName!,
          flag: pending.flag!,
          categories: pending.categories!,
          logo: pending.logo!,
          sources: [{ kind: "hls", url: line, label: "iBlix 1" }],
        });
      }
      pending = null;
    }
  }
  return out;
};

const ytLiveEmbed = (channelId: string) =>
  `https://www.youtube.com/embed/live_stream?channel=${channelId}&autoplay=1&mute=0&controls=0&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3&disablekb=1&fs=0&showinfo=0`;

const HlsPlayer = ({ src, onUnavailable }: { src: string; onUnavailable?: () => void }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    setError(null);
    let hls: Hls | null = null;
    let failed = false;
    const fail = (msg: string) => {
      if (failed) return;
      failed = true;
      setError(msg);
      // Auto-switch to next source after a brief delay so user sees the message
      if (onUnavailable) setTimeout(() => onUnavailable(), 1500);
    };
    const isM3U8 = /\.m3u8(\?|$)/i.test(src);

    if (isM3U8 && Hls.isSupported()) {
      hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => { video.play().catch(() => {}); });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) fail("This source is unavailable. Switching server…");
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl") || !isM3U8) {
      video.src = src;
      video.play().catch(() => {});
      video.onerror = () => fail("This source is unavailable. Switching server…");
    } else {
      fail("Your browser cannot play this stream.");
    }
    return () => { if (hls) hls.destroy(); };
  }, [src, onUnavailable]);

  return (
    <div className="relative w-full aspect-video bg-black">
      <video ref={videoRef} controls playsInline autoPlay className="w-full h-full bg-black" />
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/85 text-sm font-bold text-white px-4 text-center">
          <Loader2 className="h-6 w-6 animate-spin" />
          {error}
        </div>
      )}
    </div>
  );
};

const YouTubeEmbed = ({ channelId }: { channelId: string }) => (
  <div className="relative w-full aspect-video bg-black overflow-hidden">
    <iframe
      title="Live channel"
      src={ytLiveEmbed(channelId)}
      className="absolute inset-0 w-full h-full"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      frameBorder={0}
    />
    {/* Mask the YouTube top title/info overlay */}
    <div className="pointer-events-none absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-black via-black/90 to-transparent" />
    {/* Mask the bottom YouTube title bar / watermark */}
    <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-black via-black/90 to-transparent" />
    {/* Right side "Watch on YouTube" badge */}
    <div className="pointer-events-none absolute top-2 right-2 h-10 w-44 bg-black rounded" />
  </div>
);

// ChannelLogo with cache + fallback chain
const ChannelLogo = ({
  name, logo, fallbackId, className,
}: { name: string; logo: string; fallbackId: string; className?: string }) => {
  const [src, setSrc] = useState(() => {
    if (logo) return logo;
    const cache = loadLogoCache();
    return cache[fallbackId] || clearbitFallback(name);
  });
  const triedRef = useRef<Set<string>>(new Set());

  const onError = () => {
    triedRef.current.add(src);
    const cb = clearbitFallback(name);
    if (!triedRef.current.has(cb)) { setSrc(cb); return; }
    // Give up: hide
    setSrc("");
  };

  const onLoad = () => {
    if (src && !src.startsWith("data:")) {
      const cache = loadLogoCache();
      if (cache[fallbackId] !== src) {
        cache[fallbackId] = src;
        saveLogoCache(cache);
      }
    }
  };

  if (!src) return <Tv className={className || "h-10 w-10 text-muted-foreground"} />;
  return (
    <img src={src} alt={name} loading="lazy" onError={onError} onLoad={onLoad}
      className={className || "h-12 w-auto max-w-[80%] object-contain"} />
  );
};

// ===== Dominant color extraction (for solid coloured Live TV cards) =====
const COLOR_CACHE_KEY = "iblix:logoColor:v1";
const loadColorCache = (): Record<string, string> => {
  try { return JSON.parse(localStorage.getItem(COLOR_CACHE_KEY) || "{}"); } catch { return {}; }
};
const saveColorCache = (c: Record<string, string>) => {
  try { localStorage.setItem(COLOR_CACHE_KEY, JSON.stringify(c)); } catch {}
};

const extractDominantColor = (img: HTMLImageElement): { r: number; g: number; b: number } | null => {
  try {
    const size = 32;
    const canvas = document.createElement("canvas");
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;
    const buckets: Record<string, { r: number; g: number; b: number; count: number }> = {};
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
      if (a < 200) continue;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mx > 240 && mn > 230) continue; // near-white
      if (mx < 25) continue; // near-black
      if (mx - mn < 22) continue; // greys
      const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
      const b2 = buckets[key] || (buckets[key] = { r: 0, g: 0, b: 0, count: 0 });
      b2.r += r; b2.g += g; b2.b += b; b2.count++;
    }
    let best: { r: number; g: number; b: number; count: number } | null = null;
    for (const k in buckets) if (!best || buckets[k].count > best.count) best = buckets[k];
    if (!best) return null;
    return { r: Math.round(best.r / best.count), g: Math.round(best.g / best.count), b: Math.round(best.b / best.count) };
  } catch { return null; }
};

const useDominantColor = (id: string, logo: string, name: string) => {
  const [color, setColor] = useState<string | null>(() => {
    const cache = loadColorCache();
    return cache[id] || null;
  });
  useEffect(() => {
    if (color) return;
    const src = logo || clearbitFallback(name);
    if (!src) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.onload = () => {
      const c = extractDominantColor(img);
      if (c) {
        const rgb = `${c.r},${c.g},${c.b}`;
        setColor(rgb);
        const cache = loadColorCache();
        cache[id] = rgb;
        saveColorCache(cache);
      }
    };
    img.src = src;
  }, [id, logo, name, color]);
  return color;
};

const ChannelCard = ({ ch, onOpen }: { ch: Channel; onOpen: () => void }) => {
  const color = useDominantColor(ch.id, ch.logo, ch.name);
  let bg = "hsl(var(--card))";
  let fg = "hsl(var(--foreground))";
  let sub = "hsl(var(--muted-foreground))";
  if (color) {
    const [r, g, b] = color.split(",").map(Number);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const dark = lum < 0.55;
    bg = `rgb(${r},${g},${b})`;
    fg = dark ? "#ffffff" : "#0a0a0a";
    sub = dark ? "rgba(255,255,255,0.78)" : "rgba(0,0,0,0.65)";
  }
  return (
    <button
      onClick={onOpen}
      style={{ backgroundColor: bg, color: fg }}
      className="group relative rounded-xl overflow-hidden border border-black/10 dark:border-white/10 shadow-md hover:shadow-xl hover:scale-[1.02] transition-all aspect-[4/3] flex flex-col items-center justify-center p-3 text-center"
    >
      <ChannelLogo
        name={ch.name}
        logo={ch.logo}
        fallbackId={ch.id}
        className="h-12 w-auto max-w-[80%] object-contain mb-2 drop-shadow group-hover:scale-105 transition-transform"
      />
      <p className="text-xs font-extrabold line-clamp-2" style={{ color: fg }}>{ch.name}</p>
      <span className="mt-1 text-[10px] font-bold uppercase" style={{ color: sub }}>
        {ch.flag} {ch.country}
      </span>
      {ch.featured && (
        <span className="absolute top-1.5 left-1.5 text-[8px] font-extrabold bg-white/90 text-black rounded-full px-1.5 py-0.5">HD</span>
      )}
      <span className="absolute top-1.5 right-1.5 text-[9px] font-extrabold bg-red-600 text-white rounded-full px-1.5 py-0.5 shadow">LIVE</span>
    </button>
  );
};

const M3U_URL = "https://iptv-org.github.io/iptv/index.m3u";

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
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(M3U_URL);
        const text = await res.text();
        const parsed = parseM3U(text);

        const merged: Channel[] = [];
        // Curated first
        for (const c of CURATED) {
          const sources: Source[] = [];
          if (c.hls) sources.push({ kind: "hls", url: c.hls, label: "iBlix 1" });
          if (c.youtubeChannelId)
            sources.push({ kind: "youtube", ytChannelId: c.youtubeChannelId, label: c.hls ? "YouTube" : "iBlix Live" });
          if (sources.length === 0) continue;
          merged.push({
            id: c.id,
            name: c.name,
            country: c.country,
            countryName: COUNTRY_NAMES[c.country] || c.country,
            flag: COUNTRY_FLAGS[c.country] || "🌍",
            categories: c.categories,
            logo: c.logo,
            sources,
            featured: true,
          });
        }
        const seenNames = new Set(merged.map((m) => m.name.toLowerCase()));
        for (const ch of parsed) {
          if (seenNames.has(ch.name.toLowerCase())) continue;
          merged.push(ch);
        }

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
    return () => { cancelled = true; };
  }, []);

  const countries = useMemo(() => {
    const map = new Map<string, { code: string; name: string; flag: string; count: number }>();
    for (const c of channels) {
      if (!c.country) continue;
      const e = map.get(c.country);
      if (e) e.count++;
      else map.set(c.country, { code: c.country, name: c.countryName, flag: c.flag, count: 1 });
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [channels]);

  const allCategories = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of channels) {
      for (const cat of c.categories) {
        map.set(cat, (map.get(cat) || 0) + 1);
      }
    }
    return Array.from(map.entries())
      .filter(([k]) => k && k !== "undefined")
      .sort((a, b) => b[1] - a[1]);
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

  useEffect(() => { setVisible(60); }, [category, country, query]);

  const currentSource = active?.sources[activeSourceIdx];

  // Sidebar content reused in Sheet (mobile) and aside (desktop)
  const SidebarBody = () => (
    <div className="flex flex-col gap-4 text-sm">
      <div>
        <h3 className="text-[11px] uppercase font-extrabold text-muted-foreground tracking-wider mb-2">Featured</h3>
        <div className="flex flex-col gap-1">
          {FEATURED_CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => { setCategory(c); setSidebarOpen(false); }}
              className={`text-left rounded-lg px-3 py-2 text-xs font-extrabold transition-colors ${
                category === c
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              {CATEGORY_LABELS[c] || c}
            </button>
          ))}
        </div>
      </div>
      {allCategories.length > 0 && (
        <div>
          <h3 className="text-[11px] uppercase font-extrabold text-muted-foreground tracking-wider mb-2">All categories</h3>
          <div className="flex flex-col gap-1 max-h-[50vh] overflow-y-auto pr-1">
            {allCategories.map(([cat, count]) => (
              <button
                key={cat}
                onClick={() => { setCategory(cat); setSidebarOpen(false); }}
                className={`text-left rounded-lg px-3 py-1.5 text-xs font-bold transition-colors flex items-center justify-between ${
                  category === cat
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-muted"
                }`}
              >
                <span className="capitalize truncate">{CATEGORY_LABELS[cat] || cat}</span>
                <span className="text-[10px] opacity-70 ml-2">{count}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="relative min-h-screen">
      <Navbar />
      <div className="pt-20 pb-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            {/* Mobile sidebar trigger */}
            <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
              <SheetTrigger asChild>
                <button
                  aria-label="Open categories"
                  className="lg:hidden flex items-center justify-center h-10 w-10 rounded-full bg-card border border-border text-foreground"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 overflow-y-auto">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2"><Menu className="h-4 w-4" /> Live categories</SheetTitle>
                </SheetHeader>
                <div className="mt-4"><SidebarBody /></div>
              </SheetContent>
            </Sheet>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground leading-none flex items-center gap-2">
                <Radio className="h-5 w-5 text-primary" /> Live TV
              </h1>
              <p className="text-[11px] sm:text-xs text-muted-foreground font-semibold mt-1">
                {loading ? "Loading channels…" : `${channels.length.toLocaleString()} free channels`}
              </p>
            </div>
          </div>
        </div>

        {active && currentSource && (
          <div className="mb-6 rounded-xl overflow-hidden border border-border bg-card shadow-xl">
            {currentSource.kind === "youtube" && currentSource.ytChannelId ? (
              <YouTubeEmbed channelId={currentSource.ytChannelId} />
            ) : (
              <HlsPlayer
                src={currentSource.url!}
                onUnavailable={() => {
                  if (active && activeSourceIdx < active.sources.length - 1) {
                    setActiveSourceIdx(activeSourceIdx + 1);
                  }
                }}
              />
            )}
            <div className="flex items-center justify-between gap-3 px-4 py-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                <ChannelLogo name={active.name} logo={active.logo} fallbackId={active.id} className="h-6 w-auto object-contain" />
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
                          activeSourceIdx === i ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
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

        <div className="flex gap-6">
          {/* Desktop sidebar */}
          <aside className="hidden lg:block w-60 shrink-0 sticky top-24 self-start max-h-[calc(100vh-7rem)] overflow-y-auto rounded-xl bg-card border border-border p-3">
            <SidebarBody />
          </aside>

          <div className="flex-1 min-w-0">
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search channels"
                className="w-full pl-9 pr-3 py-2 rounded-full bg-card border border-border text-sm font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Featured chips (also visible on desktop, redundant w/ sidebar but quick access) */}
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-3 mb-2 lg:hidden">
              {FEATURED_CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`flex-shrink-0 rounded-full px-4 py-1.5 text-xs font-extrabold transition-colors ${
                    category === c ? "bg-primary text-primary-foreground" : "bg-card border border-border text-muted-foreground hover:text-foreground"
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
                    country === "ALL" ? "bg-foreground text-background" : "bg-card border border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  🌍 All countries
                </button>
                {countries.slice(0, 80).map((c) => (
                  <button
                    key={c.code}
                    onClick={() => setCountry(c.code)}
                    className={`flex-shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                      country === c.code ? "bg-foreground text-background" : "bg-card border border-border text-muted-foreground hover:text-foreground"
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
              <p className="text-sm text-muted-foreground text-center py-10 font-semibold">No channels match your filters.</p>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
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
                      <ChannelLogo
                        name={ch.name}
                        logo={ch.logo}
                        fallbackId={ch.id}
                        className="h-12 w-auto max-w-[80%] object-contain mb-2 group-hover:scale-105 transition-transform"
                      />
                      <p className="text-xs font-extrabold text-foreground line-clamp-2">{ch.name}</p>
                      <span className="mt-1 text-[10px] font-bold text-muted-foreground uppercase">
                        {ch.flag} {ch.country}
                      </span>
                      {ch.featured && (
                        <span className="absolute top-1.5 left-1.5 text-[8px] font-extrabold bg-primary text-primary-foreground rounded-full px-1.5 py-0.5">HD</span>
                      )}
                      <span className="absolute top-1.5 right-1.5 text-[9px] font-extrabold bg-red-600 text-white rounded-full px-1.5 py-0.5">LIVE</span>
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
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default Live;
