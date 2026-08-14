import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useSubscription } from "@/hooks/use-subscription";
import slide1 from "@/assets/premium-slide-1.jpg";
import slide2 from "@/assets/premium-slide-2.jpg";
import slide3 from "@/assets/premium-slide-3.jpg";
import slide4 from "@/assets/premium-slide-4.jpg";

const SLIDES = [
  {
    img: slide1,
    kicker: "Go Premium",
    title: "Download to your device gallery",
    sub: "Save titles and watch offline anytime, anywhere.",
  },
  {
    img: slide2,
    kicker: "Best quality",
    title: "Stream in crisp Full HD & 4K",
    sub: "Pick any available quality, no throttling.",
  },
  {
    img: slide3,
    kicker: "No interruptions",
    title: "Ad-free from start to credits",
    sub: "Pure cinema — nothing between you and the story.",
  },
  {
    img: slide4,
    kicker: "Everywhere",
    title: "Phone, tablet and TV — one plan",
    sub: "Continue watching across all your devices.",
  },
];

const INTERVAL = 4500;

/**
 * Home banner promoting Premium: an auto-advancing carousel of benefit slides
 * that slides right-to-left. Hidden for users who are already active.
 */
const GoPremiumBanner = () => {
  const { active, loading } = useSubscription();
  const [index, setIndex] = useState(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (active || loading) return;
    timer.current = window.setInterval(
      () => setIndex((i) => (i + 1) % SLIDES.length),
      INTERVAL,
    );
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [active, loading]);

  if (loading || active) return null;

  return (
    <div className="px-4 sm:px-6 max-w-7xl mx-auto pt-4">
      <Link
        to="/premium"
        className="group relative block overflow-hidden rounded-[3px] ring-1 ring-black/10 bg-white"
        aria-label="Go Premium"
      >
        <div
          className="flex w-full"
          style={{
            transform: `translateX(-${index * 100}%)`,
            transition: "transform 600ms cubic-bezier(0.4,0,0.2,1)",
          }}
        >
          {SLIDES.map((s) => (
            <div key={s.title} className="relative flex w-full shrink-0 items-stretch bg-white">
              {/* Text — left */}
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-3 pl-4 pr-3 sm:py-5 sm:pl-6">
                <p className="text-[10px] sm:text-xs font-black uppercase tracking-[0.18em] text-primary">
                  {s.kicker}
                </p>
                <p className="line-clamp-2 text-sm sm:text-lg font-extrabold leading-tight text-neutral-900">
                  {s.title}
                </p>
                <p className="line-clamp-1 text-[11px] sm:text-sm font-semibold text-neutral-500">
                  {s.sub}
                </p>
                <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-[3px] bg-primary px-3 py-1.5 text-[11px] sm:text-sm font-extrabold text-primary-foreground">
                  Go Premium
                  <ChevronRight className="h-4 w-4" strokeWidth={3} />
                </span>
              </div>

              {/* Image — right */}
              <div className="relative w-[38%] sm:w-[42%] shrink-0">
                <img
                  src={s.img}
                  alt=""
                  loading="lazy"
                  width={1024}
                  height={512}
                  className="h-[130px] sm:h-[170px] w-full object-cover"
                />
                <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-white to-transparent" />
              </div>
            </div>
          ))}
        </div>

        {/* Dots */}
        <div className="absolute bottom-2 left-4 sm:left-6 flex gap-1.5">
          {SLIDES.map((s, i) => (
            <span
              key={s.title}
              className={`h-1 rounded-full transition-all ${
                i === index ? "w-5 bg-primary" : "w-1.5 bg-neutral-300"
              }`}
            />
          ))}
        </div>
      </Link>
    </div>
  );

};

export default GoPremiumBanner;
