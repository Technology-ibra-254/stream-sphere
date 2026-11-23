import { dedupePages } from "@/lib/plex-paging";
import { useState, useEffect, useRef, useMemo, type ReactNode } from "react";
import {
  Flame, Crown, MonitorPlay, Globe2, Layers, Shuffle, Star,
  Swords, Skull, Rocket, Ghost, Mountain, Gavel, Fingerprint, Castle,
  Laugh, Palette, Heart, Drama,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import PlexHero from "@/components/PlexHero";
import PlexRow from "@/components/PlexRow";
import PlexCard from "@/components/PlexCard";
import ContinueWatchingRow from "@/components/ContinueWatchingRow";
import GoPremiumBanner from "@/components/GoPremiumBanner";
import ProvidersRow from "@/components/ProvidersRow";
import BottomNav from "@/components/BottomNav";
import { useInstalledApp, detectInstalledApp } from "@/hooks/use-installed-app";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import Landing from "@/pages/Landing";

import { SplashScreen } from "@/components/SplashScreen";

import DownloadAppBanner from "@/components/DownloadAppBanner";
import { OnboardingScreen, shouldShowOnboarding } from "@/components/OnboardingScreen";
import {
  usePlexHome,
  usePlexTrending,
  usePlexRanking,
  usePlexByGenreInfinite,
  usePlexByCountryInfinite,
  type PlexItem,
} from "@/hooks/use-plexhd";
import { getCachedThumb, setCachedThumb } from "@/lib/category-thumb-cache";
import { isSafeForHomepage } from "@/lib/homepage-content";

const SPLASH_SHOWN_KEY = "iblix_splash_shown";
const LANDING_SEEN_KEY = "iblix_landing_seen";

const Index = () => {
  // Splash + onboarding are installed-app only. In website mode the user
  // lands straight on the home page (onboarding moves to the sign-up flow).
  const isInstalledApp = useInstalledApp();
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const [showSplash, setShowSplash] = useState(
    () => detectInstalledApp() && !sessionStorage.getItem(SPLASH_SHOWN_KEY),
  );
  const [showLanding, setShowLanding] = useState(
    () => !detectInstalledApp() && !sessionStorage.getItem(LANDING_SEEN_KEY),
  );
  const catalogEnabled = isInstalledApp || !showLanding || !!user;
  const showPublicLanding = !isInstalledApp && showLanding && !authLoading && !user;
  const INITIAL_ROWS = 4;
  const STEP = 3;
  const [visibleCount, setVisibleCount] = useState(INITIAL_ROWS);
  const rowVisible = (index: number) => visibleCount > index;
  const dismissLanding = () => {
    sessionStorage.setItem(LANDING_SEEN_KEY, "true");
    setShowLanding(false);
  };
  const [showOnboarding, setShowOnboarding] = useState(false);

  const handleSplashComplete = () => {
    setShowSplash(false);
    sessionStorage.setItem(SPLASH_SHOWN_KEY, "true");
    if (isInstalledApp && shouldShowOnboarding()) setShowOnboarding(true);
  };


  const home = usePlexHome(catalogEnabled);
  const trending = usePlexTrending();
  const topMovies = usePlexRanking("movie", catalogEnabled);
  const topSeries = usePlexRanking("tv", catalogEnabled);

  const action = usePlexByGenreInfinite(1, "Action", catalogEnabled);
  const comedy = usePlexByGenreInfinite(1, "Comedy", catalogEnabled && rowVisible(13));
  const horror = usePlexByGenreInfinite(1, "Horror", catalogEnabled && rowVisible(8));
  const romance = usePlexByGenreInfinite(1, "Romance", catalogEnabled && rowVisible(15));
  const thriller = usePlexByGenreInfinite(1, "Thriller", catalogEnabled);
  const sciFi = usePlexByGenreInfinite(1, "Sci-Fi", catalogEnabled && rowVisible(7));
  const animation = usePlexByGenreInfinite(1, "Animation", catalogEnabled && rowVisible(14));
  const adventure = usePlexByGenreInfinite(1, "Adventure", catalogEnabled && rowVisible(9));
  const crime = usePlexByGenreInfinite(1, "Crime", catalogEnabled && rowVisible(10));
  const mystery = usePlexByGenreInfinite(1, "Mystery", catalogEnabled && rowVisible(11));
  const fantasy = usePlexByGenreInfinite(1, "Fantasy", catalogEnabled && rowVisible(12));

  const seriesDrama = usePlexByGenreInfinite(2, "Drama", catalogEnabled && rowVisible(16));
  const seriesComedy = usePlexByGenreInfinite(2, "Comedy", catalogEnabled && rowVisible(19));
  const seriesAction = usePlexByGenreInfinite(2, "Action", catalogEnabled && rowVisible(17));
  const seriesMystery = usePlexByGenreInfinite(2, "Mystery", catalogEnabled && rowVisible(18));

  const fromUS = usePlexByCountryInfinite(1, "United States", catalogEnabled && rowVisible(20));
  const fromIndia = usePlexByCountryInfinite(1, "India", catalogEnabled && rowVisible(21));
  const fromKorea = usePlexByCountryInfinite(2, "Korea", catalogEnabled && rowVisible(22));
  const fromNigeria = usePlexByCountryInfinite(1, "Nigeria", catalogEnabled && rowVisible(23));

  // Deduped, order-stable list produced by the query's `select`. Falls back to
  // a local flatten+dedupe for any query that doesn't provide it.
  const flat = (q: {
    data?: { items?: PlexItem[]; pages?: { items?: PlexItem[] }[] };
  }): PlexItem[] => (q.data?.items ?? dedupePages(q.data?.pages)).filter(isSafeForHomepage);
  const safeItems = (items: PlexItem[] | undefined) => (items ?? []).filter(isSafeForHomepage);


  // Build a diversified "Mixed Picks" pool by interleaving across genres so no
  // single genre (e.g. Romance) dominates the visible cards.
  // Memoized so heavy array flattening/deduping doesn't run on every scroll frame.
  const mixedPicks = useMemo(() => {
    const seen = new Set<string>();
    const pools: PlexItem[][] = [
      flat(action), flat(thriller), flat(sciFi), flat(adventure),
      flat(crime), flat(mystery), flat(fantasy), flat(horror),
      flat(comedy), flat(animation),
    ];
    const out: PlexItem[] = [];
    const max = Math.max(0, ...pools.map((p) => p.length));
    for (let i = 0; i < max; i++) {
      for (const pool of pools) {
        const it = pool[i];
        if (it && !seen.has(it.detailPath)) {
          seen.add(it.detailPath);
          out.push(it);
        }
      }
    }
    return out;
  }, [
    action.data, thriller.data, sciFi.data, adventure.data,
    crime.data, mystery.data, fantasy.data, horror.data,
    comedy.data, animation.data,
  ]);

  // Hero shows the latest, trending, and popular titles interleaved so each
  // slide is clearly categorized with a badge.
  // Memoized so it doesn't recalculate on every render tick.
  const heroItems = useMemo(() => {
    const seen = new Set<string>();
    const out: { item: PlexItem; badge: "Latest" | "Trending" | "Popular" }[] = [];
    const pools: { pool: PlexItem[]; badge: "Latest" | "Trending" | "Popular" }[] = [
      { pool: safeItems(home.data), badge: "Latest" },
      { pool: safeItems(trending.data), badge: "Trending" },
      { pool: [...safeItems(topMovies.data), ...safeItems(topSeries.data)], badge: "Popular" },
    ];
    const max = Math.max(0, ...pools.map((p) => p.pool.length));
    for (let i = 0; i < max; i++) {
      for (const { pool, badge } of pools) {
        const it = pool[i];
        if (it && !seen.has(it.detailPath)) {
          seen.add(it.detailPath);
          out.push({ item: it, badge });
        }
      }
    }
    return out;
  }, [home.data, trending.data, topMovies.data, topSeries.data]);

  // Helper to wire an infinite-query hook into a PlexRow with endless scroll.
  const rowProps = (q: ReturnType<typeof usePlexByGenreInfinite>) => ({
    items: flat(q),
    isLoading: q.isLoading,
    onLoadMore: () => q.fetchNextPage(),
    hasMore: !!q.hasNextPage,
    isFetchingMore: q.isFetchingNextPage,
  });

  // Use the first item's artwork as a "live" category icon when available.
  // Falls back to the persisted thumbnail from a previous session so the tiny
  // poster next to each category title renders instantly instead of popping in
  // after the API resolves. Refreshes the cache whenever a fresh URL arrives.
  const firstImage = (key: string, items: PlexItem[] | undefined) => {
    const fresh = items?.[0]?.imageUrl;
    if (fresh) setCachedThumb(key, fresh);
    return fresh ?? getCachedThumb(key);
  };

  // Progressive vertical endless scroll: render an initial batch of rows and
  // reveal more as the sentinel enters the viewport.
  const rows: { key: string; node: ReactNode }[] = [
    { key: "trending", node: <PlexRow title={t("rows.trending")} icon={<Flame className="h-5 w-5 text-primary" />} iconImage={firstImage("trending", safeItems(trending.data))} items={safeItems(trending.data)} isLoading={trending.isLoading} /> },
    { key: "mixed", node: <PlexRow title={t("rows.mixed")} icon={<Shuffle className="h-5 w-5 text-primary" />} iconImage={firstImage("mixed", mixedPicks)} items={mixedPicks} isLoading={action.isLoading && thriller.isLoading} /> },
    { key: "featured", node: <PlexRow title={t("rows.featured")} icon={<Star className="h-5 w-5 text-primary" />} iconImage={firstImage("featured", safeItems(home.data))} items={safeItems(home.data)} isLoading={home.isLoading} /> },
    { key: "top-movies", node: <PlexRow title={t("rows.topMovies")} icon={<Crown className="h-5 w-5 text-primary" />} iconImage={firstImage("top-movies", safeItems(topMovies.data))} items={safeItems(topMovies.data)} isLoading={topMovies.isLoading} /> },
    { key: "top-series", node: <PlexRow title={t("rows.topSeries")} icon={<MonitorPlay className="h-5 w-5 text-primary" />} iconImage={firstImage("top-series", safeItems(topSeries.data))} items={safeItems(topSeries.data)} isLoading={topSeries.isLoading} /> },
    { key: "action", node: <PlexRow title={t("rows.action")} icon={<Swords className="h-5 w-5 text-primary" />} iconImage={firstImage("action", flat(action))} {...rowProps(action)} /> },
    { key: "thriller", node: <PlexRow title={t("rows.thriller")} icon={<Skull className="h-5 w-5 text-primary" />} iconImage={firstImage("thriller", flat(thriller))} {...rowProps(thriller)} /> },
    { key: "sci-fi", node: <PlexRow title={t("rows.sciFi")} icon={<Rocket className="h-5 w-5 text-primary" />} iconImage={firstImage("sci-fi", flat(sciFi))} {...rowProps(sciFi)} /> },
    { key: "horror", node: <PlexRow title={t("rows.horror")} icon={<Ghost className="h-5 w-5 text-primary" />} iconImage={firstImage("horror", flat(horror))} {...rowProps(horror)} /> },
    { key: "adventure", node: <PlexRow title={t("rows.adventure")} icon={<Mountain className="h-5 w-5 text-primary" />} iconImage={firstImage("adventure", flat(adventure))} {...rowProps(adventure)} /> },
    { key: "crime", node: <PlexRow title={t("rows.crime")} icon={<Gavel className="h-5 w-5 text-primary" />} iconImage={firstImage("crime", flat(crime))} {...rowProps(crime)} /> },
    { key: "mystery", node: <PlexRow title={t("rows.mystery")} icon={<Fingerprint className="h-5 w-5 text-primary" />} iconImage={firstImage("mystery", flat(mystery))} {...rowProps(mystery)} /> },
    { key: "fantasy", node: <PlexRow title={t("rows.fantasy")} icon={<Castle className="h-5 w-5 text-primary" />} iconImage={firstImage("fantasy", flat(fantasy))} {...rowProps(fantasy)} /> },
    { key: "comedy", node: <PlexRow title={t("rows.comedy")} icon={<Laugh className="h-5 w-5 text-primary" />} iconImage={firstImage("comedy", flat(comedy))} {...rowProps(comedy)} /> },
    { key: "animation", node: <PlexRow title={t("rows.animation")} icon={<Palette className="h-5 w-5 text-primary" />} iconImage={firstImage("animation", flat(animation))} {...rowProps(animation)} /> },
    { key: "romance", node: <PlexRow title={t("rows.romance")} icon={<Heart className="h-5 w-5 text-primary" />} iconImage={firstImage("romance", flat(romance))} {...rowProps(romance)} /> },
    { key: "drama-series", node: <PlexRow title={t("rows.dramaSeries")} icon={<Drama className="h-5 w-5 text-primary" />} iconImage={firstImage("drama-series", flat(seriesDrama))} {...rowProps(seriesDrama)} /> },
    { key: "action-series", node: <PlexRow title={t("rows.actionSeries")} icon={<Swords className="h-5 w-5 text-primary" />} iconImage={firstImage("action-series", flat(seriesAction))} {...rowProps(seriesAction)} /> },
    { key: "mystery-series", node: <PlexRow title={t("rows.mysterySeries")} icon={<Fingerprint className="h-5 w-5 text-primary" />} iconImage={firstImage("mystery-series", flat(seriesMystery))} {...rowProps(seriesMystery)} /> },
    { key: "comedy-series", node: <PlexRow title={t("rows.comedySeries")} icon={<Laugh className="h-5 w-5 text-primary" />} iconImage={firstImage("comedy-series", flat(seriesComedy))} {...rowProps(seriesComedy)} /> },
    { key: "from-us", node: <PlexRow title={t("rows.fromUS")} icon={<Globe2 className="h-5 w-5 text-primary" />} iconImage={firstImage("from-us", flat(fromUS))} {...rowProps(fromUS)} /> },
    { key: "from-india", node: <PlexRow title={t("rows.fromIndia")} icon={<Globe2 className="h-5 w-5 text-primary" />} iconImage={firstImage("from-india", flat(fromIndia))} {...rowProps(fromIndia)} /> },
    { key: "from-korea", node: <PlexRow title={t("rows.fromKorea")} icon={<Globe2 className="h-5 w-5 text-primary" />} iconImage={firstImage("from-korea", flat(fromKorea))} {...rowProps(fromKorea)} /> },
    { key: "from-nigeria", node: <PlexRow title={t("rows.fromNigeria")} icon={<Globe2 className="h-5 w-5 text-primary" />} iconImage={firstImage("from-nigeria", flat(fromNigeria))} {...rowProps(fromNigeria)} /> },
  ];

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    if (visibleCount >= rows.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((n) => Math.min(rows.length, n + STEP));
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visibleCount, rows.length]);

  // ---- Endless 2-column card grid, shown once all category rows are revealed ----
  // Romance intentionally excluded from the grid pool to keep the "More to Explore"
  // section balanced — it has its own dedicated row above.
  const allInfinite = [
    action, thriller, sciFi, horror, adventure, crime, mystery, fantasy,
    comedy, animation,
    seriesDrama, seriesComedy, seriesAction, seriesMystery,
    fromUS, fromIndia, fromKorea, fromNigeria,
  ];
  const allInfiniteRef = useRef(allInfinite);
  allInfiniteRef.current = allInfinite;

  const gridPool = useMemo(() => {
    const seen = new Set<string>();
    const pools = allInfinite.map(flat);
    const out: PlexItem[] = [];
    const max = Math.max(0, ...pools.map((p) => p.length));
    for (let i = 0; i < max; i++) {
      for (const pool of pools) {
        const it = pool[i];
        if (it && !seen.has(it.detailPath)) {
          seen.add(it.detailPath);
          out.push(it);
        }
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, allInfinite.map((q) => q.data));

  const gridSentinelRef = useRef<HTMLDivElement | null>(null);
  const gridActive = visibleCount >= rows.length;
  const anyHasMore = allInfinite.some((q) => q.hasNextPage);

  useEffect(() => {
    if (!gridActive) return;
    const el = gridSentinelRef.current;
    if (!el) return;
    if (!anyHasMore) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        // Load one small batch per sentinel entry; don't recreate this observer
        // after each response or it will drain every feed while the sentinel stays visible.
        let fired = 0;
        for (const q of allInfiniteRef.current) {
          if (fired >= 4) break;
          if (q.hasNextPage && !q.isFetchingNextPage) {
            q.fetchNextPage();
            fired++;
          }
        }
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [gridActive, anyHasMore]);

  // Splash waits until initial featured/trending data is in cache so the
  // home screen appears fully populated rather than skeletons behind the fade.
  const contentReady =
    !home.isLoading && !trending.isLoading &&
    ((home.data?.length ?? 0) > 0 || (trending.data?.length ?? 0) > 0);

  // Website mode: signed-out visitors see the Netflix-style landing page first.
  if (showPublicLanding) {
    return <Landing onEnter={dismissLanding} />;
  }

  return (
    <>
      {showSplash && <SplashScreen ready={contentReady} onComplete={handleSplashComplete} />}
      {!showSplash && <DownloadAppBanner />}
      
      {showOnboarding && <OnboardingScreen onComplete={() => setShowOnboarding(false)} />}
      <div className="relative min-h-screen bg-background">
        {/* Active hero poster color softly spans the full top edge. */}
        <div className="hero-ambient pointer-events-none fixed inset-x-0 top-0 z-0 h-[65vh]" />
        {/* Left-side dark gradient fading toward center — dark mode only */}
        <div className="page-gradient pointer-events-none fixed inset-y-0 left-0 z-0 w-[45vw] bg-[radial-gradient(ellipse_at_left,rgba(0,0,0,0.82)_0%,rgba(0,0,0,0.38)_45%,transparent_72%)]" />

        <Navbar />

        <PlexHero items={heroItems ?? []} />

        <div className="home-feed relative z-10 mt-4 space-y-2 pb-24 sm:mt-6 sm:space-y-3">
          <ProvidersRow />
          <GoPremiumBanner />
          <ContinueWatchingRow />

          {rows.slice(0, visibleCount).map((r) => (
            <div key={r.key}>{r.node}</div>
          ))}

          {visibleCount < rows.length && (
            <div ref={sentinelRef} className="h-16 flex items-center justify-center">
              <div className="h-6 w-6 rounded-full border-2 border-primary/40 border-t-primary animate-spin" />
            </div>
          )}

          {gridActive && gridPool.length > 0 && (
            <section className="home-shelf section-reveal-enter mx-auto max-w-[1600px] px-4 pt-8 sm:px-7 sm:pt-10">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                  <Layers className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-primary">Find your next favorite</p>
                  <h2 className="text-reveal-wipe text-xl font-black tracking-tight text-foreground sm:text-2xl">More to Explore</h2>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {gridPool.map((item) => (
                  <PlexCard key={item.detailPath} item={item} />
                ))}
              </div>
              {anyHasMore && (
                <div ref={gridSentinelRef} className="h-20 flex items-center justify-center">
                  <div className="h-6 w-6 rounded-full border-2 border-primary/40 border-t-primary animate-spin" />
                </div>
              )}
            </section>
          )}
        </div>

        <BottomNav />
      </div>
    </>
  );
};

export default Index;
