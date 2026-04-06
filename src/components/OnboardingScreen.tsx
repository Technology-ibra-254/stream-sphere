import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Film, Download, Star, Tv, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import iblixLogo from "@/assets/iblix-logo-full.png";

const ONBOARDING_KEY = "iblix_onboarding_done";

interface OnboardingScreenProps {
  onComplete: () => void;
}

const SLIDES = [
  {
    icon: Film,
    title: "Unlimited Movies & Shows",
    description: "Stream thousands of movies and TV series in HD & 4K quality, completely free.",
    color: "text-primary",
  },
  {
    icon: Tv,
    title: "Watch Anywhere",
    description: "Enjoy on your phone, tablet, or desktop. Your watchlist syncs across all devices.",
    color: "text-primary",
  },
  {
    icon: Download,
    title: "Download & Watch Offline",
    description: "Save your favorites and watch them offline, anytime, anywhere — no internet needed.",
    color: "text-primary",
  },
  {
    icon: Star,
    title: "Personalized For You",
    description: "Get recommendations based on what you love. Rate, review, and build your watchlist.",
    color: "text-primary",
  },
];

export const OnboardingScreen = ({ onComplete }: OnboardingScreenProps) => {
  const [currentSlide, setCurrentSlide] = useState(0);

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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[190] flex flex-col bg-background"
    >
      {/* Skip */}
      <div className="flex justify-between items-center p-4 pt-6">
        <img src={iblixLogo} alt="iBlix" className="h-8 w-auto" />
        {!isLast && (
          <button
            onClick={handleSkip}
            className="text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            Skip
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center text-center"
          >
            <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-8">
              <Icon className="h-12 w-12 text-primary" />
            </div>
            <h2 className="text-2xl font-extrabold text-foreground mb-3">
              {slide.title}
            </h2>
            <p className="text-base text-muted-foreground max-w-xs leading-relaxed">
              {slide.description}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Dots & Button */}
      <div className="p-6 pb-10 space-y-6">
        <div className="flex justify-center gap-2">
          {SLIDES.map((_, i) => (
            <div
              key={i}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === currentSlide
                  ? "w-8 bg-primary"
                  : "w-2 bg-muted-foreground/30"
              }`}
            />
          ))}
        </div>
        <Button
          onClick={handleNext}
          className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-base gap-2"
        >
          {isLast ? "Get Started" : "Next"}
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>
    </motion.div>
  );
};

export const shouldShowOnboarding = () => !localStorage.getItem(ONBOARDING_KEY);
