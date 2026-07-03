import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Film, Download, Star, Tv, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import iblixLogo from "@/assets/logo.png";
import { useTrending } from "@/hooks/use-tmdb";
import { backdropUrl } from "@/lib/tmdb";

const ONBOARDING_KEY = "iblix_onboarding_done";

interface OnboardingScreenProps {
  onComplete: () => void;
}

const SLIDES = [
  {
    icon: Film,
    title: "Unlimited entertainment. One app.",
    description: "Thousands of movies and TV shows, streamed instantly — no fees, no limits.",
  },
  {
    icon: Tv,
    title: "Watch Anywhere",
    description: "Enjoy on your phone, tablet, or desktop. Your watchlist syncs across all devices.",
  },
  {
    icon: Download,
    title: "Download & Watch Offline",
    description: "Save your favorites and watch them offline, anytime, anywhere — no internet needed.",
  },
  {
    icon: Star,
    title: "Personalized For You",
    description: "Pick a category to dive in — or browse your full library on the home page.",
  },
];

const ONBOARDING_GENRES = [
  { label: "Trending", path: "/" },
  { label: "Action", path: "/browse?genre=28" },
  { label: "Comedy", path: "/browse?genre=35" },
  { label: "Drama", path: "/browse?genre=18" },
  { label: "Horror", path: "/browse?genre=27" },
  { label: "Romance", path: "/browse?genre=10749" },
  { label: "Sci-Fi", path: "/browse?genre=878" },
  { label: "Animation", path: "/browse?genre=16" },
  { label: "TV Series", path: "/browse?type=tv" },
];

export const OnboardingScreen = ({ onComplete }: OnboardingScreenProps) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const { data: trending } = useTrending();
  const navigate = useNavigate();

  const backdrops = (trending?.results || [])
    .filter((m) => m.backdrop_path)
    .slice(0, 4)
    .map((m) => backdropUrl(m.backdrop_path, "w1280"));

  const finish = () => {
    localStorage.setItem(ONBOARDING_KEY, "true");
    onComplete();
  };

  const handleNext = () => {
    if (currentSlide < SLIDES.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      finish();
    }
  };

  const handleGenrePick = (path: string) => {
    finish();
    if (path !== "/") navigate(path);
  };

  const slide = SLIDES[currentSlide];
  const Icon = slide.icon;
  const isLast = currentSlide === SLIDES.length - 1;
  const backdrop = backdrops[currentSlide];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[190] flex flex-col bg-background overflow-hidden"
    >
      {/* Backdrop */}
      <AnimatePresence mode="wait">
        {backdrop && (
          <motion.div
            key={`bg-${currentSlide}`}
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="absolute inset-0 z-0"
          >
            <img src={backdrop} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/60 to-background" />
            <div className="absolute inset-0 bg-background/40 backdrop-blur-[2px]" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="relative z-10 flex justify-between items-center p-4 pt-6">
        <img src={iblixLogo} alt="iBlix" className="h-8 w-auto" />
        {!isLast && (
          <button
            onClick={finish}
            className="text-sm font-bold text-foreground/90 hover:text-foreground transition-colors"
          >
            Skip
          </button>
        )}
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center text-center w-full"
          >
            <div className="mb-6">
              <Icon className="h-20 w-20 text-primary drop-shadow-2xl" strokeWidth={2} />
            </div>
            <h2 className="text-3xl font-extrabold text-foreground mb-3 drop-shadow-lg">
              {slide.title}
            </h2>
            <p className="text-base text-foreground/90 max-w-xs leading-relaxed font-medium drop-shadow mb-6">
              {slide.description}
            </p>

            {isLast && (
              <div className="w-full max-w-md">
                <p className="text-xs uppercase tracking-widest text-foreground/70 font-extrabold mb-3">
                  Pick a category to start
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {ONBOARDING_GENRES.map((g) => (
                    <button
                      key={g.label}
                      onClick={() => handleGenrePick(g.path)}
                      className="rounded-full bg-background/70 backdrop-blur-md border border-border px-4 py-2 text-sm font-extrabold text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Dots & button */}
      <div className="relative z-10 p-6 pb-10 space-y-6">
        <div className="flex justify-center gap-2">
          {SLIDES.map((_, i) => (
            <div
              key={i}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === currentSlide ? "w-8 bg-primary" : "w-2 bg-foreground/30"
              }`}
            />
          ))}
        </div>
        <Button
          onClick={handleNext}
          className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-base gap-2 shadow-xl"
        >
          {isLast ? "Get Started" : "Next"}
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>
    </motion.div>
  );
};

export const shouldShowOnboarding = () => !localStorage.getItem(ONBOARDING_KEY);
