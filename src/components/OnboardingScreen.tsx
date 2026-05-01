import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Film, Download, Star, Tv, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import iblixLogo from "@/assets/iblix-logo-full.png";
import { useTrending } from "@/hooks/use-tmdb";
import { backdropUrl } from "@/lib/tmdb";

const ONBOARDING_KEY = "iblix_onboarding_done";

interface OnboardingScreenProps {
  onComplete: () => void;
}

const SLIDES = [
  {
    icon: Film,
    title: "Unlimited Movies & Shows",
    description: "Stream thousands of movies and TV series in HD & 4K quality, completely free.",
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
    description: "Get recommendations based on what you love. Rate, review, and build your watchlist.",
  },
];

export const OnboardingScreen = ({ onComplete }: OnboardingScreenProps) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const { data: trending } = useTrending();

  // Pick 4 backdrops from trending content
  const backdrops = (trending?.results || [])
    .filter((m) => m.backdrop_path)
    .slice(0, 4)
    .map((m) => backdropUrl(m.backdrop_path, "w1280"));

  const handleNext = () => {
    if (currentSlide < SLIDES.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      localStorage.setItem(ONBOARDING_KEY, "true");
      onComplete();
    }
  };

  const handleSkip = () => {
    localStorage.setItem(ONBOARDING_KEY, "true");
    onComplete();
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
      {/* Backdrop image */}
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
            <img
              src={backdrop}
              alt=""
              className="h-full w-full object-cover"
            />
            {/* Gradient overlays for legibility */}
            <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/60 to-background" />
            <div className="absolute inset-0 bg-background/40 backdrop-blur-[2px]" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Skip */}
      <div className="relative z-10 flex justify-between items-center p-4 pt-6">
        <img src={iblixLogo} alt="iBlix" className="h-8 w-auto" />
        {!isLast && (
          <button
            onClick={handleSkip}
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
            className="flex flex-col items-center text-center"
          >
            <div className="w-24 h-24 rounded-full bg-primary/20 backdrop-blur-md ring-2 ring-primary/40 flex items-center justify-center mb-8 shadow-2xl">
              <Icon className="h-12 w-12 text-primary" />
            </div>
            <h2 className="text-3xl font-extrabold text-foreground mb-3 drop-shadow-lg">
              {slide.title}
            </h2>
            <p className="text-base text-foreground/90 max-w-xs leading-relaxed font-medium drop-shadow">
              {slide.description}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Dots & Button */}
      <div className="relative z-10 p-6 pb-10 space-y-6">
        <div className="flex justify-center gap-2">
          {SLIDES.map((_, i) => (
            <div
              key={i}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === currentSlide
                  ? "w-8 bg-primary"
                  : "w-2 bg-foreground/30"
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
