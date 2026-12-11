import { useQuery } from "@tanstack/react-query";
import * as tmdb from "@/lib/tmdb";

export const useTrending = (page = "1") =>
  useQuery({ queryKey: ["trending", page], queryFn: () => tmdb.getTrending(page) });

export const usePopularMovies = (page = "1") =>
  useQuery({ queryKey: ["popular-movies", page], queryFn: () => tmdb.getPopularMovies(page) });

export const useTopRated = (page = "1") =>
  useQuery({ queryKey: ["top-rated", page], queryFn: () => tmdb.getTopRated(page) });

export const useNowPlaying = (page = "1") =>
  useQuery({ queryKey: ["now-playing", page], queryFn: () => tmdb.getNowPlaying(page) });

export const useUpcoming = (page = "1") =>
  useQuery({ queryKey: ["upcoming", page], queryFn: () => tmdb.getUpcoming(page) });

export const useUpcomingTV = (page = "1") =>
  useQuery({ queryKey: ["upcoming-tv", page], queryFn: () => tmdb.getUpcomingTV(page) });

export const usePopularTV = (page = "1") =>
  useQuery({ queryKey: ["popular-tv", page], queryFn: () => tmdb.getPopularTV(page) });

export const useTopRatedTV = (page = "1") =>
  useQuery({ queryKey: ["top-rated-tv", page], queryFn: () => tmdb.getTopRatedTV(page) });

export const useMoviesByGenre = (genreId: string, page = "1") =>
  useQuery({ queryKey: ["movies-genre", genreId, page], queryFn: () => tmdb.getMoviesByGenre(genreId, page), enabled: !!genreId });

export const useMovieDetails = (id: string) =>
  useQuery({ queryKey: ["movie", id], queryFn: () => tmdb.getMovieDetails(id), enabled: !!id });

export const useTVDetails = (id: string) =>
  useQuery({ queryKey: ["tv", id], queryFn: () => tmdb.getTVDetails(id), enabled: !!id });

export const useMovieCredits = (id: string) =>
  useQuery({ queryKey: ["movie-credits", id], queryFn: () => tmdb.getMovieCredits(id), enabled: !!id });

export const useTVCredits = (id: string) =>
  useQuery({ queryKey: ["tv-credits", id], queryFn: () => tmdb.getTVCredits(id), enabled: !!id });

export const useMovieVideos = (id: string) =>
  useQuery({ queryKey: ["movie-videos", id], queryFn: () => tmdb.getMovieVideos(id), enabled: !!id });

export const useTVVideos = (id: string) =>
  useQuery({ queryKey: ["tv-videos", id], queryFn: () => tmdb.getTVVideos(id), enabled: !!id });

export const useSimilarMovies = (id: string) =>
  useQuery({ queryKey: ["similar-movies", id], queryFn: () => tmdb.getSimilarMovies(id), enabled: !!id });

export const useSimilarTV = (id: string) =>
  useQuery({ queryKey: ["similar-tv", id], queryFn: () => tmdb.getSimilarTV(id), enabled: !!id });

export const useSeasonEpisodes = (tvId: string, seasonNumber: string) =>
  useQuery({ queryKey: ["season", tvId, seasonNumber], queryFn: () => tmdb.getSeasonEpisodes(tvId, seasonNumber), enabled: !!tvId && !!seasonNumber });

export const useSearch = (query: string, page = "1") =>
  useQuery({ queryKey: ["search", query, page], queryFn: () => tmdb.searchMulti(query, page), enabled: query.length >= 2 });
