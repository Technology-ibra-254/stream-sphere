import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTrending } from "@/hooks/use-tmdb";
import { posterUrl } from "@/lib/tmdb";

const ONBOARDING_KEY = "iblix_onboarding_done";

interface OnboardingScreenProps {
  onComplete: () => void;
}

type SlideKind = "collage" | "landing";

interface Slide {
  kind: SlideKind;
  title: string;
  description: string;
}

const SLIDES: Slide[] = [
  {
    kind: "collage",
    title: "Your Cinema, Anytime.",
    description: "Watch anywhere, anytime — unlimited entertainment at your fingertips.",
  },
  {
    kind: "collage",
    title: "Lights. Camera. Stream!",
    description: "Dive into your favorite movies and shows in seconds.",
  },
  {
    kind: "collage",
    title: "Download & Watch Offline.",
    description: "Save your favorites and enjoy them anywhere, even without internet.",
  },
  {
    kind: "landing",
    title: "Unlimited movies, series, and more",
    description: "Free forever. No ads. No limits.",
  },
];

/** Netflix-style stacked poster collage — fills the top half of every slide. */
const PosterCollage = ({ posters }: { posters: string[] }) => {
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
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/70 to-black" />
    </div>
  );
};

/** Netflix-style landing slide: hero + email CTA + Trending Now row. */
const LandingSlide = ({
  posters,
  onGetStarted,
}: {
  posters: { url: string; title: string }[];
  onGetStarted: () => void;
}) => {
  const [email, setEmail] = useState("");
  const top3 = posters.slice(0, 6);

  return (
    <div className="absolute inset-0 overflow-y-auto bg-black">
      {/* Hero */}
      <div className="relative">
        {/* Backdrop collage */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="grid grid-cols-4 gap-1 opacity-60 blur-[1px]">
            {posters.slice(0, 12).map((p, i) => (
              <div key={i} className="aspect-[2/3] bg-neutral-900">
                {p.url && <img src={p.url} alt="" className="w-full h-full object-cover" />}
              </div>
            ))}
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/60 to-black" />
        </div>

        <div className="relative px-6 pt-14 pb-10 text-center">
          <div className="flex items-center justify-between mb-16">
            <span className="text-red-600 text-3xl font-black tracking-tighter">iBlix</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
            Unlimited movies, series, and more
          </h1>
          <p className="mt-4 text-base text-white/90 font-medium">
            Free forever. No ads. No limits.
          </p>
          <p className="mt-6 text-sm text-white/80 leading-relaxed max-w-sm mx-auto">
            Ready to watch? Enter your email to create or restart your iBlix account.
          </p>

          <div className="mt-6 space-y-3 max-w-sm mx-auto">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full h-14 bg-black/60 border border-white/40 rounded-md px-4 text-white placeholder-white/60 outline-none focus:border-white transition-colors"
            />
            <Button
              onClick={onGetStarted}
              className="w-full h-14 bg-red-600 hover:bg-red-700 text-white font-extrabold text-lg rounded-md flex items-center justify-center gap-1"
            >
              Get Started <ChevronRight className="h-6 w-6" />
            </Button>
          </div>
        </div>
      </div>

      {/* Trending Now */}
      <div className="px-6 pt-2 pb-6">
        <h2 className="text-white font-extrabold text-xl mb-3">Trending on iBlix</h2>
        <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-6 px-6 pb-2">
          {top3.map((p, i) => (
            <div key={i} className="relative shrink-0 w-32">
              <div className="absolute -left-3 bottom-0 text-white font-black leading-none select-none z-10"
                   style={{ fontSize: "6rem", WebkitTextStroke: "2px white", color: "transparent" }}>
                {i + 1}
              </div>
              <div className="aspect-[2/3] rounded-md overflow-hidden bg-neutral-900 ml-6">
                {p.url && <img src={p.url} alt={p.title} className="w-full h-full object-cover" />}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* More Reasons band */}
      <div className="px-6 pb-24">
        <h2 className="text-white font-extrabold text-xl mb-3">More Reasons to Join</h2>
        <div className="rounded-xl bg-gradient-to-br from-indigo-900 via-purple-900 to-red-900 p-5 text-white">
          <p className="font-bold text-lg">Watch on any device.</p>
          <p className="text-sm text-white/80 mt-1">
            Stream on your phone, tablet, laptop, or TV — no downloads, no fees.
          </p>
        </div>
      </div>
    </div>
  );
};

export const OnboardingScreen = ({ onComplete }: OnboardingScreenProps) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const { data: trending } = useTrending();
  const navigate = useNavigate();

  const posterObjs = (trending?.results || [])
    .filter((m) => m.poster_path)
    .slice(0, 20)
    .map((m) => ({ url: posterUrl(m.poster_path, "w342"), title: m.title || m.name || "" }));
  const posters = posterObjs.map((p) => p.url);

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
  const isLanding = slide.kind === "landing";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[190] flex flex-col bg-black overflow-hidden"
    >
      {isLanding ? (
        <div className="relative flex-1 min-h-0">
          <LandingSlide posters={posterObjs} onGetStarted={goToAuth} />
          {/* Floating controls for landing slide */}
          <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-black via-black/90 to-transparent px-6 pt-6 pb-6 safe-bottom">
            <div className="flex justify-center gap-2 mb-3">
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
            <div className="flex items-center justify-between max-w-md mx-auto">
              <button
                onClick={() => setCurrentSlide((i) => Math.max(0, i - 1))}
                className="text-white/70 font-bold text-sm px-3 py-2"
              >
                Back
              </button>
              <button
                onClick={() => setCurrentSlide((i) => Math.min(SLIDES.length - 1, i + 1))}
                className="text-white font-bold text-sm px-3 py-2"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="relative flex-1 min-h-0">
            <PosterCollage posters={posters} />
          </div>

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
        </>
      )}
    </motion.div>
  );
};

export const shouldShowOnboarding = () => !localStorage.getItem(ONBOARDING_KEY);
