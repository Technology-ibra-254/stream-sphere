import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Info } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { backdropUrl, type Movie } from "@/lib/tmdb";

interface HeroSliderProps {
  movies: Movie[];
}

const HeroSlider = ({ movies }: HeroSliderProps) => {
  const [current, setCurrent] = useState(0);
  const navigate = useNavigate();
  const items = movies.slice(0, 10); // Show 10 hero items instead of 5

  useEffect(() => {
    if (!items.length) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % items.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [items.length]);

  if (!items.length) return null;

  const movie = items[current];
  const title = movie.title || movie.name || "";
  const year = (movie.release_date || movie.first_air_date || "").slice(0, 4);
  const isTV = !!movie.name && !movie.title;

  return (
    <div className="relative h-[75vh] min-h-[500px] w-full overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={movie.id}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.8 }}
          className="absolute inset-0"
        >
          <img
            src={backdropUrl(movie.backdrop_path, "original")}
            alt={title}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />
        </motion.div>
      </AnimatePresence>

      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 px-4 pb-20 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={movie.id}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold text-foreground mb-3 max-w-2xl leading-tight">
              {title}
            </h1>
            <div className="flex items-center gap-3 text-sm text-muted-foreground mb-4">
              <span className="text-primary font-semibold">
                ⭐ {movie.vote_average.toFixed(1)}
              </span>
              {year && <span>{year}</span>}
              {isTV && <span className="rounded bg-primary/20 px-2 py-0.5 text-xs text-primary">TV Series</span>}
            </div>
            <p className="text-sm sm:text-base text-muted-foreground max-w-xl mb-6 line-clamp-3">
              {movie.overview}
            </p>
            <div className="flex gap-3">
              <Button
                onClick={() => navigate(isTV ? `/watch/tv/${movie.id}?s=1&e=1` : `/watch/movie/${movie.id}`)}
                className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
              >
                <Play className="h-4 w-4 fill-current" /> Stream Now
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate(isTV ? `/series/${movie.id}` : `/movie/${movie.id}`)}
                className="gap-2 border-transparent bg-white text-black hover:bg-white/90 font-extrabold"
              >
                <Info className="h-4 w-4" /> More Info
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Progress dots */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5">
        {items.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className="relative h-1.5 rounded-full overflow-hidden transition-all"
            style={{ width: i === current ? 32 : 12 }}
          >
            <div className="absolute inset-0 bg-muted-foreground/40 rounded-full" />
            {i === current && (
              <motion.div
                className="absolute inset-0 bg-primary rounded-full"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 5, ease: "linear" }}
                style={{ transformOrigin: "left" }}
              />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

export default HeroSlider;
