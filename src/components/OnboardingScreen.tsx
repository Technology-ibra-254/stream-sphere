import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useTrending } from "@/hooks/use-tmdb";
import { posterUrl } from "@/lib/tmdb";

const ONBOARDING_KEY = "iblix_onboarding_done";

interface OnboardingScreenProps {
  onComplete: () => void;
}

const SLIDES = [
  {
    title: "Your Cinema, Anytime.",
    description: "Watch anywhere, anytime — unlimited entertainment at your fingertips.",
  },
  {
    title: "Lights. Camera. Stream!",
    description: "Dive into your favorite movies and shows in seconds.",
  },
  {
    title: "Download & Watch Offline.",
    description: "Save your favorites and enjoy them anywhere, even without internet.",
  },
];

/** Netflix-style stacked poster collage — fills the top half of every slide. */
const PosterCollage = ({ posters }: { posters: string[] }) => {
  // Build 4 columns of scrolling posters, alternating directions.
  const cols = 4;
  const rows = 4;
  const shuffled = (offset: number) =>
    Array.from({ length: rows }, (_, i) => posters[(i + offset) % Math.max(posters.length, 1)]);

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 flex gap-2 p-2 opacity-90">
        {Array.from({ length: cols }).map((_, c) => {
          const items = shuffled(c * 3);
          const reverse = c % 2 === 1;
          return (
            <motion.div
              key={c}
              className="flex-1 flex flex-col gap-2"
              animate={{ y: reverse ? [0, -180] : [-180, 0] }}
              transition={{ duration: 22 + c * 3, repeat: Infinity, ease: "linear" }}
            >
              {[...items, ...items].map((src, i) => (
                <div key={i} className="aspect-[2/3] rounded-md overflow-hidden bg-neutral-900">
                  {src && <img src={src} alt="" className="w-full h-full object-cover" loading="lazy" />}
                </div>
              ))}
            </motion.div>
          );
        })}
      </div>
      {/* Fade to black at bottom half */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/70 to-black" />
    </div>
  );
};

export const OnboardingScreen = ({ onComplete }: OnboardingScreenProps) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const { data: trending } = useTrending();
  const navigate = useNavigate();

  const posters = (trending?.results || [])
    .filter((m) => m.poster_path)
    .slice(0, 20)
    .map((m) => posterUrl(m.poster_path, "w342"));

  const finish = () => {
    localStorage.setItem(ONBOARDING_KEY, "true");
    onComplete();
  };

  const goToAuth = () => {
    finish();
    navigate("/profile");
  };

  const slide = SLIDES[currentSlide];
  const isLast = currentSlide === SLIDES.length - 1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[190] flex flex-col bg-black overflow-hidden"
    >
      {/* Top: scrolling poster collage */}
      <div className="relative flex-1 min-h-0">
        <PosterCollage posters={posters} />
      </div>

      {/* Bottom: text + CTAs on solid black */}
      <div className="relative z-10 bg-black px-6 pt-2 pb-10 safe-bottom">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="text-center max-w-md mx-auto"
          >
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              {slide.title}
            </h1>
            <p className="mt-3 text-sm text-white/70 leading-relaxed">
              {slide.description}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Dots */}
        <div className="flex justify-center gap-2 mt-5">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentSlide(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === currentSlide ? "w-6 bg-red-600" : "w-1.5 bg-white/30"
              }`}
            />
          ))}
        </div>

        {/* Buttons */}
        <div className="mt-6 space-y-3 max-w-md mx-auto">
          <Button
            onClick={() => {
              if (isLast) goToAuth();
              else setCurrentSlide((i) => i + 1);
            }}
            className="w-full h-12 bg-red-600 hover:bg-red-700 text-white font-extrabold text-base rounded-lg shadow-lg"
          >
            {isLast ? "Start Watching" : "Start Watching"}
          </Button>
          <button
            onClick={goToAuth}
            className="w-full h-12 text-white/90 font-extrabold text-sm tracking-wide hover:text-white transition-colors"
          >
            LOG IN
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export const shouldShowOnboarding = () => !localStorage.getItem(ONBOARDING_KEY);
