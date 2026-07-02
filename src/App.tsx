import { lazy, Suspense, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { InAppBrowserProvider } from "@/components/InAppBrowser";
import { InstallDialogProvider } from "@/components/InstallAppDialog";
import Index from "./pages/Index";
import { LocalNotifications } from "@capacitor/local-notifications";
import { createIBlixFolder } from "@/services/native/filesystem";
const Browse = lazy(() => import("./pages/Browse"));
const MovieDetail = lazy(() => import("./pages/MovieDetail"));
const SeriesDetail = lazy(() => import("./pages/SeriesDetail"));
const WatchMovie = lazy(() => import("./pages/WatchMovie"));
const WatchTV = lazy(() => import("./pages/WatchTV"));
const Search = lazy(() => import("./pages/Search"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const About = lazy(() => import("./pages/About"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Downloads = lazy(() => import("./pages/Downloads"));
const Me = lazy(() => import("./pages/Me"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60 * 1000, refetchOnWindowFocus: false },
  },
});



const Loading = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
  </div>
);


const App = () => {
  useEffect(() => {
  const initializeApp = async () => {
    try {
      // Request notification permission
      await LocalNotifications.requestPermissions();

      // Create iBlix Movie Streams folder
      await createIBlixFolder();

      console.log("✅ iBlix initialized successfully.");
    } catch (error) {
      console.error("Initialization error:", error);
    }
  };

  initializeApp();
}, []);

  return (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <InstallDialogProvider>
      <InAppBrowserProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/browse" element={<Browse />} />
                <Route path="/movie/:id" element={<MovieDetail />} />
                <Route path="/series/:id" element={<SeriesDetail />} />
                <Route path="/watch/movie/:id" element={<WatchMovie />} />
                <Route path="/watch/tv/:id" element={<WatchTV />} />
                <Route path="/search" element={<Search />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/about" element={<About />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/downloads" element={<Downloads />} />
                <Route path="/me" element={<Me />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </InAppBrowserProvider>
      </InstallDialogProvider>
    </AuthProvider>
  </QueryClientProvider>
  );
};

export default App;
