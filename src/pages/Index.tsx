import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search as SearchIcon, TrendingUp, Film, Tv, Star, Clapperboard, CalendarDays } from "lucide-react";
import Navbar from "@/components/Navbar";
import HeroSlider from "@/components/HeroSlider";
import MovieRow from "@/components/MovieRow";
import ContinueWatchingRow from "@/components/ContinueWatchingRow";
import BottomNav from "@/components/BottomNav";
import AppDownloadBanner from "@/components/AppDownloadBanner";
import PWAInstallPrompt from "@/components/PWAInstallPrompt";
import { SplashScreen } from "@/components/SplashScreen";
import { useTrending, usePopularMovies, useTopRated, useNowPlaying, useUpcoming, usePopularTV } from "@/hooks/use-tmdb";

const SPLASH_SHOWN_KEY = "iblix_splash_shown";

const CATEGORIES = [
  { label: "Trending", icon: TrendingUp },
  { label: "Movies", icon: Film },
  { label: "TV Series", icon: Tv },
  { label: "Top Rated", icon: Star },
  { label: "New", icon: Clapperboard },
  { label: "Coming Soon", icon: CalendarDays },
];

const Index = () => {
  const [showSplash, setShowSplash] = useState(() => {
    if (sessionStorage.getItem(SPLASH_SHOWN_KEY)) return false;
    return true;
  });
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const handleSplashComplete = () => {
    setShowSplash(false);
    sessionStorage.setItem(SPLASH_SHOWN_KEY, "true");
  };

  const trending = useTrending();
  const popular = usePopularMovies();
  const topRated = useTopRated();
  const nowPlaying = useNowPlaying();
  const upcoming = useUpcoming();
  const popularTV = usePopularTV();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleCategoryClick = (label: string) => {
    switch (label) {
      case "Trending": document.getElementById("section-trending")?.scrollIntoView({ behavior: "smooth" }); break;
      case "Movies": navigate("/browse?type=movie"); break;
      case "TV Series": navigate("/browse?type=tv"); break;
      case "Top Rated": document.getElementById("section-toprated")?.scrollIntoView({ behavior: "smooth" }); break;
      case "New": document.getElementById("section-nowplaying")?.scrollIntoView({ behavior: "smooth" }); break;
      case "Coming Soon": document.getElementById("section-upcoming")?.scrollIntoView({ behavior: "smooth" }); break;
    }
  };

  return (
    <>
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
      <div className="min-h-screen bg-background">
        <Navbar />
        <PWAInstallPrompt />
        <HeroSlider movies={trending.data?.results || []} />
        <div className="relative z-10 -mt-16 space-y-2 pb-8">
          <ContinueWatchingRow />
          <div id="section-trending"><MovieRow title="Trending Now" icon={<TrendingUp className="h-5 w-5 text-primary" />} movies={trending.data?.results} isLoading={trending.isLoading} /></div>
          <MovieRow title="Popular Movies" icon={<Film className="h-5 w-5 text-primary" />} movies={popular.data?.results} isLoading={popular.isLoading} />
          <div id="section-toprated"><MovieRow title="Top Rated" icon={<Star className="h-5 w-5 text-primary" />} movies={topRated.data?.results} isLoading={topRated.isLoading} /></div>
          <div id="section-nowplaying"><MovieRow title="Now Playing" icon={<Clapperboard className="h-5 w-5 text-primary" />} movies={nowPlaying.data?.results} isLoading={nowPlaying.isLoading} /></div>
          <div id="section-upcoming"><MovieRow title="Coming Soon" icon={<CalendarDays className="h-5 w-5 text-primary" />} movies={upcoming.data?.results} isLoading={upcoming.isLoading} /></div>
          <MovieRow title="Popular TV Series" icon={<Tv className="h-5 w-5 text-primary" />} movies={popularTV.data?.results} isLoading={popularTV.isLoading} />
        </div>

        {/* Search bar + Categories */}
        <div className="px-4 sm:px-6 pb-24 max-w-7xl mx-auto">
          <form onSubmit={handleSearch} className="relative mb-6">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search movies, TV shows..."
              className="w-full h-12 rounded-xl border border-border bg-card pl-12 pr-4 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary text-sm"
            />
          </form>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.label}
                  onClick={() => handleCategoryClick(cat.label)}
                  className="flex-shrink-0 flex items-center gap-1.5 rounded-lg bg-secondary px-4 py-2.5 text-sm font-bold text-foreground hover:bg-accent transition-colors"
                >
                  <Icon className="h-4 w-4 text-primary" /> {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        <AppDownloadBanner />
        <BottomNav />
      </div>
    </>
  );
};

export default Index;
