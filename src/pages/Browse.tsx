import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import Footer from "@/components/Footer";
import MovieCard from "@/components/MovieCard";
import { Skeleton } from "@/components/ui/skeleton";
import { usePopularMovies, usePopularTV, useMoviesByGenre } from "@/hooks/use-tmdb";
import { GENRE_MAP } from "@/lib/tmdb";

const GENRES = [
  { label: "All", value: "" },
  { label: "Action", value: "action" },
  { label: "Comedy", value: "comedy" },
  { label: "Drama", value: "drama" },
  { label: "Horror", value: "horror" },
  { label: "Romance", value: "romance" },
  { label: "Sci-Fi", value: "sci-fi" },
  { label: "Animation", value: "animation" },
  { label: "Documentary", value: "documentary" },
  { label: "Kids", value: "kids" },
  { label: "Thriller", value: "thriller" },
];

const Browse = () => {
  const [searchParams] = useSearchParams();
  const type = searchParams.get("type") || "movie";
  const [selectedGenre, setSelectedGenre] = useState("");
  const [page] = useState("1");

  const genreId = GENRE_MAP[selectedGenre] || "";
  const genreMovies = useMoviesByGenre(genreId, page);
  const popularMovies = usePopularMovies(page);
  const popularTV = usePopularTV(page);

  const showGenre = selectedGenre && genreId;
  const data = showGenre ? genreMovies.data?.results : type === "tv" ? popularTV.data?.results : popularMovies.data?.results;
  const isLoading = showGenre ? genreMovies.isLoading : type === "tv" ? popularTV.isLoading : popularMovies.isLoading;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-20 pb-8 px-4 sm:px-6 max-w-7xl mx-auto">
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-2xl sm:text-3xl font-bold text-foreground mb-6">
          Browse {type === "tv" ? "TV Series" : "Movies"}
        </motion.h1>

        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-4 mb-6">
          {GENRES.map((g) => (
            <button
              key={g.value}
              onClick={() => setSelectedGenre(g.value)}
              className={`flex-shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                selectedGenre === g.value ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 sm:gap-4">
          {isLoading
            ? Array.from({ length: 18 }).map((_, i) => <Skeleton key={i} className="aspect-[2/3] rounded-lg" />)
            : data?.map((movie, i) => (
                <motion.div
                  key={movie.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                  className="w-full"
                >
                  <MovieCard movie={movie} />
                </motion.div>
              ))}
        </div>
      </div>
      <Footer />
      <BottomNav />
    </div>
  );
};

export default Browse;
