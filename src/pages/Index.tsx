import { App as CapacitorApp } from "@capacitor/app";
import { Dialog } from "@capacitor/dialog";
import { Capacitor } from "@capacitor/core";
import { useState, useEffect } from "react";
import { Flame, Crown, MonitorPlay, Sparkles, Globe2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import PlexHero from "@/components/PlexHero";
import PlexRow from "@/components/PlexRow";
import ContinueWatchingRow from "@/components/ContinueWatchingRow";
import BottomNav from "@/components/BottomNav";

import { SplashScreen } from "@/components/SplashScreen";
import { OnboardingScreen, shouldShowOnboarding } from "@/components/OnboardingScreen";
import {
  usePlexHome,
  usePlexTrending,
  usePlexRanking,
  usePlexByGenreInfinite,
  usePlexByCountryInfinite,
  type PlexItem,
} from "@/hooks/use-plexhd";

const SPLASH_SHOWN_KEY = "iblix_splash_shown";

const Index = () => {
  const [showSplash, setShowSplash] = useState(() => !sessionStorage.getItem(SPLASH_SHOWN_KEY));
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listener = CapacitorApp.addListener("backButton", async ({ canGoBack }) => {
      if (canGoBack) return;
      const { value } = await Dialog.confirm({
        title: "Exit iBlix",
        message: "Are you sure you want to exit the app?",
        okButtonTitle: "Exit",
        cancelButtonTitle: "Cancel",
      });
      if (value) CapacitorApp.exitApp();
    });
    return () => { listener.then((l) => l.remove()); };
  }, []);

  const handleSplashComplete = () => {
    setShowSplash(false);
    sessionStorage.setItem(SPLASH_SHOWN_KEY, "true");
    if (shouldShowOnboarding()) setShowOnboarding(true);
  };

  const home = usePlexHome();
  const trending = usePlexTrending();
  const topMovies = usePlexRanking("movie");
  const topSeries = usePlexRanking("tv");

  const action = usePlexByGenre(1, "Action");
  const comedy = usePlexByGenre(1, "Comedy");
  const horror = usePlexByGenre(1, "Horror");
  const romance = usePlexByGenre(1, "Romance");
  const thriller = usePlexByGenre(1, "Thriller");
  const sciFi = usePlexByGenre(1, "Sci-Fi");
  const animation = usePlexByGenre(1, "Animation");

  const seriesDrama = usePlexByGenre(2, "Drama");
  const seriesComedy = usePlexByGenre(2, "Comedy");

  const fromUS = usePlexByCountry(1, "United States");
  const fromIndia = usePlexByCountry(1, "India");
  const fromKorea = usePlexByCountry(2, "Korea");
  const fromNigeria = usePlexByCountry(1, "Nigeria");

  const heroItems = (() => {
    const seen = new Set<string>();
    const out: typeof trending.data = [] as any;
    const pools = [trending.data ?? [], topMovies.data ?? [], topSeries.data ?? [], home.data ?? []];
    const max = Math.max(...pools.map((p) => p.length));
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
  })();

  return (
    <>
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
      {showOnboarding && <OnboardingScreen onComplete={() => setShowOnboarding(false)} />}
      <div className="relative min-h-screen bg-background">
        <Navbar />

        <PlexHero items={heroItems ?? []} />

        <div className="relative z-10 mt-4 space-y-2 pb-24">
          <ContinueWatchingRow />

          <PlexRow title="Trending Now" icon={<Flame className="h-5 w-5 text-primary" />} items={trending.data} isLoading={trending.isLoading} />
          <PlexRow title="Featured" icon={<Sparkles className="h-5 w-5 text-primary" />} items={home.data} isLoading={home.isLoading} />
          <PlexRow title="Top Movies" icon={<Crown className="h-5 w-5 text-primary" />} items={topMovies.data} isLoading={topMovies.isLoading} />
          <PlexRow title="Top Series" icon={<MonitorPlay className="h-5 w-5 text-primary" />} items={topSeries.data} isLoading={topSeries.isLoading} />

          <PlexRow title="Action" items={action.data} isLoading={action.isLoading} />
          <PlexRow title="Comedy" items={comedy.data} isLoading={comedy.isLoading} />
          <PlexRow title="Horror" items={horror.data} isLoading={horror.isLoading} />
          <PlexRow title="Romance" items={romance.data} isLoading={romance.isLoading} />
          <PlexRow title="Thriller" items={thriller.data} isLoading={thriller.isLoading} />
          <PlexRow title="Sci-Fi" items={sciFi.data} isLoading={sciFi.isLoading} />
          <PlexRow title="Animation" items={animation.data} isLoading={animation.isLoading} />

          <PlexRow title="Drama Series" icon={<MonitorPlay className="h-5 w-5 text-primary" />} items={seriesDrama.data} isLoading={seriesDrama.isLoading} />
          <PlexRow title="Comedy Series" icon={<MonitorPlay className="h-5 w-5 text-primary" />} items={seriesComedy.data} isLoading={seriesComedy.isLoading} />

          <PlexRow title="From the United States" icon={<Globe2 className="h-5 w-5 text-primary" />} items={fromUS.data} isLoading={fromUS.isLoading} />
          <PlexRow title="From India" icon={<Globe2 className="h-5 w-5 text-primary" />} items={fromIndia.data} isLoading={fromIndia.isLoading} />
          <PlexRow title="From Korea" icon={<Globe2 className="h-5 w-5 text-primary" />} items={fromKorea.data} isLoading={fromKorea.isLoading} />
          <PlexRow title="From Nigeria" icon={<Globe2 className="h-5 w-5 text-primary" />} items={fromNigeria.data} isLoading={fromNigeria.isLoading} />
        </div>

        <BottomNav />
      </div>
    </>
  );
};

export default Index;
