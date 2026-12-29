import { lazy, Suspense, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Outlet, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import GetAppBar from "@/components/GetAppBar";
import DownloadProgressBar from "@/components/DownloadProgressBar";
import BackButtonHandler from "@/components/BackButtonHandler";
import PageTransition from "@/components/PageTransition";

import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { LanguageProvider } from "@/contexts/LanguageContext";

import { InAppBrowserProvider } from "@/components/InAppBrowser";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import Index from "./pages/Index";
import SplashGate from "@/components/SplashGate";
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { createIBlixFolder } from "@/services/native/filesystem";
import UpdateChecker from "@/components/UpdateChecker";
import { useTv } from "@/hooks/use-tv";
import { MotionConfig } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
const TvApp = lazy(() => import("./tv/TvApp"));
const Browse = lazy(() => import("./pages/Browse"));
const PlexWatch = lazy(() => import("./pages/PlexWatch"));
const Search = lazy(() => import("./pages/Search"));
const CatalogSearch = lazy(() => import("./pages/CatalogSearch"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const About = lazy(() => import("./pages/About"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Downloads = lazy(() => import("./pages/Downloads"));
const Me = lazy(() => import("./pages/Me"));
const Premium = lazy(() => import("./pages/Premium"));
const Admin = lazy(() => import("./pages/Admin"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"));
const GetApp = lazy(() => import("./pages/GetApp"));
const LinkTv = lazy(() => import("./pages/LinkTv"));
const Categories = lazy(() => import("./pages/Categories"));
const HelpCenter = lazy(() => import("./pages/HelpCenter"));
const Notifications = lazy(() => import("./pages/Notifications"));
const RewardsCenter = lazy(() => import("./pages/RewardsCenter"));
const RewardsHowItWorks = lazy(() => import("./pages/RewardsHowItWorks"));
const ChooseCountry = lazy(() => import("./pages/ChooseCountry"));
const NewHot = lazy(() => import("./pages/NewHot"));
const FilmsShows = lazy(() => import("./pages/FilmsShows"));


const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60 * 1000, refetchOnWindowFocus: false },
  },
});

const Loading = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <LoadingSpinner size="lg" variant="primary" />
  </div>
);

const CountrySelectionGate = () => {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (user && user.user_metadata?.country_selected !== true) return <ChooseCountry />;
  return <Outlet />;
};

const App = () => {
  const isTv = useTv();
  useEffect(() => {


    const initializeApp = async () => {
      if (!Capacitor.isNativePlatform()) return;

      try {
        await LocalNotifications.requestPermissions();
        await createIBlixFolder();
      } catch (error) {
        console.error("Initialization error:", error);
      }
    };
    initializeApp();
  }, []);

  // Perf mode: no animations / transitions / smooth scrolling on the
  // Android app and TV, where they cause noticeable sluggishness.
  const perfMode = isTv || Capacitor.isNativePlatform();
  useEffect(() => {
    document.documentElement.classList.toggle("perf-mode", perfMode);
  }, [perfMode]);

  if (isTv) {
    return (
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <LanguageProvider>
          <AuthProvider>
            <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
              <Suspense fallback={<Loading />}>
                <TvApp />
              </Suspense>
            </MotionConfig>
          </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
      <LanguageProvider>
      <MotionConfig reducedMotion={perfMode ? "always" : "never"} transition={perfMode ? { duration: 0 } : undefined}>
      <AuthProvider>
        <SplashGate />
        <InAppBrowserProvider>
          <TooltipProvider>

            <Toaster />
            <Sonner />
            <UpdateChecker />
            <BrowserRouter>
              <BackButtonHandler />
              <Suspense fallback={<Loading />}>
                <PageTransition>
                <Routes>
                  <Route path="/auth/callback" element={<AuthCallback />} />
                  <Route element={<CountrySelectionGate />}>
                  <Route path="/" element={<Index />} />
                  <Route path="/browse" element={<Browse />} />
                  <Route path="/categories" element={<Categories />} />
                  <Route path="/new-hot" element={<NewHot />} />
                  <Route path="/films-shows" element={<FilmsShows />} />
                  {/* Legacy TMDB routes removed — content now flows exclusively through PlexHD */}
                  <Route path="/p/movie/:detailPath" element={<PlexWatch mediaType="movie" />} />
                  <Route path="/p/tv/:detailPath" element={<PlexWatch mediaType="tv" />} />
                  <Route path="/p/watch/movie/:detailPath" element={<PlexWatch mediaType="movie" />} />
                  <Route path="/p/watch/tv/:detailPath" element={<PlexWatch mediaType="tv" />} />
                  <Route path="/search" element={<Search />} />
                  <Route path="/catalog-search" element={<CatalogSearch />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/notifications" element={<Notifications />} />
                  <Route path="/rewards" element={<RewardsCenter />} />
                  <Route path="/rewards/how-it-works" element={<RewardsHowItWorks />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/downloads" element={<Downloads />} />
                  <Route path="/me" element={<Me />} />
                  <Route path="/premium" element={<Premium />} />
                  <Route path="/admin" element={<Admin />} />
                  <Route path="/payment/success" element={<PaymentSuccess />} />
                  <Route path="/get-app" element={<GetApp />} />
                  <Route path="/link" element={<LinkTv />} />
                  <Route path="/help" element={<HelpCenter />} />
                  <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
                </PageTransition>
              </Suspense>
              <GetAppBar />
              <DownloadProgressBar />
            </BrowserRouter>

          </TooltipProvider>
        </InAppBrowserProvider>
      </AuthProvider>
      </MotionConfig>
      </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>

  );
};

export default App;
