import Navbar from "@/components/Navbar";
import HeroSlider from "@/components/HeroSlider";
import MovieRow from "@/components/MovieRow";
import ContinueWatchingRow from "@/components/ContinueWatchingRow";
import BottomNav from "@/components/BottomNav";
import Footer from "@/components/Footer";
import AppDownloadBanner from "@/components/AppDownloadBanner";
import PWAInstallPrompt from "@/components/PWAInstallPrompt";
import { useTrending, usePopularMovies, useTopRated, useNowPlaying, useUpcoming, usePopularTV } from "@/hooks/use-tmdb";

const Index = () => {
  const trending = useTrending();
  const popular = usePopularMovies();
  const topRated = useTopRated();
  const nowPlaying = useNowPlaying();
  const upcoming = useUpcoming();
  const popularTV = usePopularTV();

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <PWAInstallPrompt />
      <HeroSlider movies={trending.data?.results || []} />
      <div className="relative z-10 -mt-16 space-y-2 pb-8">
        <ContinueWatchingRow />
        <MovieRow title="🔥 Trending Now" movies={trending.data?.results} isLoading={trending.isLoading} />
        <MovieRow title="🎬 Popular Movies" movies={popular.data?.results} isLoading={popular.isLoading} />
        <MovieRow title="⭐ Top Rated" movies={topRated.data?.results} isLoading={topRated.isLoading} />
        <MovieRow title="🆕 Now Playing" movies={nowPlaying.data?.results} isLoading={nowPlaying.isLoading} />
        <MovieRow title="📅 Coming Soon" movies={upcoming.data?.results} isLoading={upcoming.isLoading} />
        <MovieRow title="📺 Popular TV Series" movies={popularTV.data?.results} isLoading={popularTV.isLoading} />
      </div>
      <Footer />
      <AppDownloadBanner />
      <BottomNav />
    </div>
  );
};

export default Index;
