import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Info, ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { posterUrl, backdropUrl, type Movie } from "@/lib/tmdb";
import { useAuth } from "@/contexts/AuthContext";

interface HeroSliderProps {
  movies: Movie[];
}

const HeroSlider = ({ movies }: HeroSliderProps) => {
  const [current, setCurrent] = useState(0);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const items = movies.slice(0, 10);

  useEffect(() => {
    if (!items.length) return;
    const id = setInterval(() => setCurrent((p) => (p + 1) % items.length), 5000);
    return () => clearInterval(id);
  }, [items.length]);

  if (!items.length) return null;

  const movie = items[current];
  const prev = items[(current - 1 + items.length) % items.length];
  const next = items[(current + 1) % items.length];
  const title = movie.title || movie.name || "";
  const isTV = !!movie.name && !movie.title;
  const year = (movie.release_date || movie.first_air_date || "").slice(0, 4);
  const genres = (movie.genre_ids || []).slice(0, 3).join(" · ");

  const go = (delta: number) =>
    setCurrent((p) => (p + delta + items.length) % items.length);
  const openTarget = (path: string) => {
    if (authLoading) return;
    navigate(user ? path : "/profile?view=signin");
  };

  return (
    <div className="relative z-0 w-full pt-20 pb-4 isolate overflow-hidden">
      {/* Ambient backdrop */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`bg-${movie.id}`}
          initial={{ opacity: 0 }} animate={{ opacity: 0.35 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
          className="pointer-events-none absolute inset-0 -z-10"
        >
          <img
            src={backdropUrl(movie.backdrop_path, "w1280") || posterUrl(movie.poster_path)}
            alt=""
            className="h-full w-full object-cover scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/60 to-background" />
        </motion.div>
      </AnimatePresence>

      {/* Poster carousel: big center + peek sides */}
      <div className="relative h-[440px] sm:h-[520px] flex items-center justify-center overflow-hidden">
        {/* Prev peek */}
        <button
          aria-label="Previous"
          onClick={() => go(-1)}
          className="absolute left-0 top-1/2 -translate-y-1/2 w-[18%] h-[70%] z-10 flex items-center justify-start pl-1"
        >
          <div className="relative h-full w-full opacity-55">
            <img
              src={posterUrl(prev.poster_path)}
              alt=""
              className="absolute inset-y-6 left-0 h-[calc(100%-3rem)] w-full object-cover rounded-xl"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-background/50 rounded-xl" />
          </div>
        </button>

        {/* Center card */}
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.button
            key={movie.id}
            onClick={() => openTarget(isTV ? `/series/${movie.id}` : `/movie/${movie.id}`)}
            initial={{ opacity: 0, x: "70%", scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: "-70%", scale: 0.9 }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 h-full aspect-[2/3] max-w-[62%] rounded-2xl overflow-hidden shadow-2xl shadow-black/60 ring-1 ring-white/10"
          >
            <img
              src={posterUrl(movie.poster_path, "w780")}
              alt={title}
              className="h-full w-full object-cover"
            />
          </motion.button>
        </AnimatePresence>

        {/* Next peek */}
        <button
          aria-label="Next"
          onClick={() => go(1)}
          className="absolute right-0 top-1/2 -translate-y-1/2 w-[18%] h-[70%] z-10 flex items-center justify-end pr-1"
        >
          <div className="relative h-full w-full opacity-55">
            <img
              src={posterUrl(next.poster_path)}
              alt=""
              className="absolute inset-y-6 right-0 h-[calc(100%-3rem)] w-full object-cover rounded-xl"
            />
            <div className="absolute inset-0 bg-gradient-to-l from-transparent to-background/50 rounded-xl" />
          </div>
        </button>

        {/* Chevrons overlay */}
        <div className="hidden sm:flex absolute inset-x-0 top-1/2 -translate-y-1/2 justify-between px-4 pointer-events-none z-30">
          <button
            onClick={() => go(-1)}
            className="pointer-events-auto w-10 h-10 rounded-full bg-background/70 border border-border flex items-center justify-center text-foreground hover:bg-background"
            aria-label="Previous"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={() => go(1)}
            className="pointer-events-auto w-10 h-10 rounded-full bg-background/70 border border-border flex items-center justify-center text-foreground hover:bg-background"
            aria-label="Next"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Info + Actions */}
      <div className="text-center px-5 mt-4 max-w-2xl mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={`info-${movie.id}`}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35 }}
          >
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground truncate">{title}</h1>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground flex items-center justify-center gap-2 flex-wrap">
              {year && <span className="font-bold text-foreground/90">{year}</span>}
              {year && <span>·</span>}
              <span>{isTV ? "TV Series" : "Movie"}</span>
              {genres && <><span>·</span><span>{genres}</span></>}
              <span>·</span>
              <span>⭐ {movie.vote_average.toFixed(1)}</span>
            </p>

            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                onClick={() => openTarget(isTV ? `/series/${movie.id}` : `/movie/${movie.id}`)}
                aria-label="Details"
                className="flex flex-col items-center text-xs font-bold text-foreground/80 hover:text-foreground"
              >
                <span className="w-11 h-11 rounded-full border border-border flex items-center justify-center mb-1">
                  <Info className="h-5 w-5" />
                </span>
                Detail
              </button>

              <button
                onClick={() => openTarget(isTV ? `/watch/tv/${movie.id}?s=1&e=1` : `/watch/movie/${movie.id}`)}
                className="flex items-center gap-2 bg-primary text-primary-foreground font-extrabold uppercase tracking-wide px-8 py-3 rounded-full shadow-lg shadow-primary/30"
              >
                <Play className="h-5 w-5 fill-current" /> Watch Now
              </button>

              <button
                onClick={() => openTarget(isTV ? `/series/${movie.id}` : `/movie/${movie.id}`)}
                aria-label="Add to list"
                className="flex flex-col items-center text-xs font-bold text-foreground/80 hover:text-foreground"
              >
                <span className="w-11 h-11 rounded-full border border-border flex items-center justify-center mb-1">
                  <Info className="h-5 w-5" />
                </span>
                Add List
              </button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Dots */}
        <div className="mt-5 flex justify-center gap-1.5">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                i === current ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/40"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default HeroSlider;
