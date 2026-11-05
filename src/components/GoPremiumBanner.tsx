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
    <section className="home-shelf mx-auto max-w-[1600px] px-4 pt-5 sm:px-7 sm:pt-7">
      <Link
        to="/premium"
        className="group relative block overflow-hidden rounded-xl bg-white shadow-lg shadow-black/10 ring-1 ring-border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/35 px-2.5 py-1.5 backdrop-blur-sm">
          {SLIDES.map((s, i) => (
            <span
              key={s.alt}
              className={`h-1.5 rounded-full transition-all ${
                i === index ? "w-6 bg-primary" : "w-1.5 bg-white/70"
              }`}
            />
          ))}
        </div>
      </Link>
    </section>
  );
};

export default GoPremiumBanner;
