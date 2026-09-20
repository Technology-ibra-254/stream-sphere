import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useSubscription } from "@/hooks/use-subscription";
import slide1 from "@/assets/premium-slide-1.jpg";
import slide2 from "@/assets/premium-slide-2.jpg";
import slide3 from "@/assets/premium-slide-3.jpg";
import slide4 from "@/assets/premium-slide-4.jpg";

const SLIDES = [
  { img: slide1, alt: "Download and watch offline with iBlix Premium" },
  { img: slide2, alt: "Stream in Full HD and 4K with iBlix Premium" },
  { img: slide3, alt: "Ad-free viewing with iBlix Premium" },
  { img: slide4, alt: "One plan for phone, tablet and TV" },
];

const INTERVAL = 4500;

/**
 * Home banner promoting Premium: an auto-advancing carousel of pre-designed
 * white benefit banners. Hidden for users who are already active.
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
        className="relative block overflow-hidden rounded-[3px] ring-1 ring-black/10 bg-white"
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
            <img
              key={s.alt}
              src={s.img}
              alt={s.alt}
              loading="lazy"
              width={1536}
              height={560}
              className="w-full shrink-0 object-cover bg-white"
            />
          ))}
        </div>

        {/* Dots */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
          {SLIDES.map((s, i) => (
            <span
              key={s.alt}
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
