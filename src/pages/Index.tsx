import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { TrendingUp, Film, Tv, Star, Clapperboard, CalendarDays } from "lucide-react";
import { motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import HeroSlider from "@/components/HeroSlider";
import MovieRow from "@/components/MovieRow";
import MovieCard from "@/components/MovieCard";
import ContinueWatchingRow from "@/components/ContinueWatchingRow";
import BottomNav from "@/components/BottomNav";
import FloatingSearch from "@/components/FloatingSearch";
import { SplashScreen } from "@/components/SplashScreen";
import { OnboardingScreen, shouldShowOnboarding } from "@/components/OnboardingScreen";
import { useTrending, usePopularMovies, useTopRated, useNowPlaying, useUpcoming, usePopularTV } from "@/hooks/use-tmdb";
import { getTrending, type Movie, type PageResult } from "@/lib/tmdb";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useRef } from "react";

const SPLASH_SHOWN_KEY = "iblix_splash_shown";

const Index = () => {
  const [showSplash, setShowSplash] = useState(() => !sessionStorage.getItem(SPLASH_SHOWN_KEY));
  const [showOnboarding, setShowOnboarding] = useState(false);

  const handleSplashComplete = () => {
    setShowSplash(false);
    sessionStorage.setItem(SPLASH_SHOWN_KEY, "true");
    if (shouldShowOnboarding()) setShowOnboarding(true);
  };

  const trending = useTrending();
  const popular = usePopularMovies();
  const topRated = useTopRated();
  const nowPlaying = useNowPlaying();
  const upcoming = useUpcoming();
  const popularTV = usePopularTV();

  // Infinite "Discover" feed
  const discover = useInfiniteQuery<PageResult<Movie>>({
    queryKey: ["discover-feed"],
    queryFn: ({ pageParam = 1 }) => getTrending(String(pageParam)),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.total_pages ? last.page + 1 : undefined),
  });

  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && discover.hasNextPage && !discover.isFetchingNextPage) {
        discover.fetchNextPage();
      }
    }, { rootMargin: "400px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, [discover.hasNextPage, discover.isFetchingNextPage, discover.fetchNextPage]);

  const heroMovie = trending.data?.results?.[0];
  const heroBackdrop = heroMovie?.backdrop_path;

  return (
    <>
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
      {showOnboarding && <OnboardingScreen onComplete={() => setShowOnboarding(false)} />}
      <div className="relative min-h-screen bg-background">
        {/* Subtle full-page poster background tied to current hero */}
        {heroBackdrop && (
          <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
            <img
              src={`https://image.tmdb.org/t/p/original${heroBackdrop}`}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-30"
            />
            <div className="absolute inset-0 backdrop-blur-2xl bg-background/70" />
            <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/80 to-background" />
          </div>
        )}

        <Navbar />

        <HeroSlider movies={trending.data?.results || []} />
        <div className="relative z-10 -mt-16 space-y-2 pb-8">
          <ContinueWatchingRow />
          <MovieRow title="Trending Now" icon={<TrendingUp className="h-5 w-5 text-primary" />} movies={trending.data?.results} isLoading={trending.isLoading} />
          <MovieRow title="Popular Movies" icon={<Film className="h-5 w-5 text-primary" />} movies={popular.data?.results} isLoading={popular.isLoading} />
          <MovieRow title="Top Rated" icon={<Star className="h-5 w-5 text-primary" />} movies={topRated.data?.results} isLoading={topRated.isLoading} />
          <MovieRow title="Now Playing" icon={<Clapperboard className="h-5 w-5 text-primary" />} movies={nowPlaying.data?.results} isLoading={nowPlaying.isLoading} />
          <MovieRow title="Coming Soon" icon={<CalendarDays className="h-5 w-5 text-primary" />} movies={upcoming.data?.results} isLoading={upcoming.isLoading} />
          <MovieRow title="Popular TV Series" icon={<Tv className="h-5 w-5 text-primary" />} movies={popularTV.data?.results} isLoading={popularTV.isLoading} />
        </div>

        {/* Endless discover grid */}
        <section className="px-4 sm:px-6 pb-24 max-w-7xl mx-auto">
          <h2 className="text-lg sm:text-xl font-extrabold text-foreground mb-3 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" /> Keep Exploring
          </h2>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 sm:gap-4">
            {discover.data?.pages.flatMap((p) => p.results).map((m, i) => (
              <motion.div
                key={`${m.id}-${i}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: (i % 12) * 0.02 }}
                className="w-full"
              >
                <MovieCard movie={m} />
              </motion.div>
            ))}
            {(discover.isFetching || discover.isFetchingNextPage) &&
              Array.from({ length: 12 }).map((_, i) => (
                <Skeleton key={`s-${i}`} className="aspect-[2/3] rounded-xl" />
              ))}
          </div>
          <div ref={sentinelRef} className="h-12 flex items-center justify-center mt-4">
            {discover.isFetchingNextPage && (
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            )}
            {!discover.hasNextPage && discover.data && (
              <p className="text-xs text-muted-foreground font-bold">You're all caught up</p>
            )}
          </div>
        </section>

        <FloatingSearch />
        <BottomNav />
      </div>
    </>
  );
};

export default Index;
