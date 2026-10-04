const API_KEY = "2dca580c2a14b55200e784d157207b4d";
const BASE_URL = "https://api.themoviedb.org/3";

export const IMG_BASE = "https://image.tmdb.org/t/p";
export const posterUrl = (path: string | null, size = "w500") =>
  path ? `${IMG_BASE}/${size}${path}` : "/placeholder.svg";
export const backdropUrl = (path: string | null, size = "w1280") =>
  path ? `${IMG_BASE}/${size}${path}` : "/placeholder.svg";

async function tmdbFetch<T>(endpoint: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`${BASE_URL}${endpoint}`);
  url.searchParams.set("api_key", API_KEY);
  url.searchParams.set("language", "en-US");
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`TMDB Error: ${res.status}`);
  return res.json();
}

export interface Movie {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  vote_average: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids: number[];
  media_type?: string;
  runtime?: number;
  number_of_seasons?: number;
}

export interface MovieDetails extends Movie {
  genres: { id: number; name: string }[];
  runtime: number;
  tagline: string;
  status: string;
  budget: number;
  revenue: number;
  production_companies: { id: number; name: string; logo_path: string | null }[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  seasons?: Season[];
}

export interface Season {
  id: number;
  name: string;
  season_number: number;
  episode_count: number;
  poster_path: string | null;
  overview: string;
  air_date: string;
}

export interface Episode {
  id: number;
  name: string;
  overview: string;
  episode_number: number;
  season_number: number;
  still_path: string | null;
  vote_average: number;
  air_date: string;
  runtime: number;
}

export interface Cast {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
}

export interface Video {
  id: string;
  key: string;
  name: string;
  type: string;
  site: string;
}

export interface PageResult<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

// Movie endpoints
export const getTrending = (page = "1") =>
  tmdbFetch<PageResult<Movie>>("/trending/all/week", { page });

export const getPopularMovies = (page = "1") =>
  tmdbFetch<PageResult<Movie>>("/movie/popular", { page });

export const getTopRated = (page = "1") =>
  tmdbFetch<PageResult<Movie>>("/movie/top_rated", { page });

export const getNowPlaying = (page = "1") =>
  tmdbFetch<PageResult<Movie>>("/movie/now_playing", { page });

export const getUpcoming = (page = "1") =>
  tmdbFetch<PageResult<Movie>>("/movie/upcoming", { page });

export const getPopularTV = (page = "1") =>
  tmdbFetch<PageResult<Movie>>("/tv/popular", { page });

export const getTopRatedTV = (page = "1") =>
  tmdbFetch<PageResult<Movie>>("/tv/top_rated", { page });

export const getMoviesByGenre = (genreId: string, page = "1") =>
  tmdbFetch<PageResult<Movie>>("/discover/movie", { with_genres: genreId, page, sort_by: "popularity.desc" });

export const getTVByGenre = (genreId: string, page = "1") =>
  tmdbFetch<PageResult<Movie>>("/discover/tv", { with_genres: genreId, page, sort_by: "popularity.desc" });

export const getMovieDetails = (id: string) =>
  tmdbFetch<MovieDetails>(`/movie/${id}`);

export const getTVDetails = (id: string) =>
  tmdbFetch<MovieDetails>(`/tv/${id}`);

export const getMovieCredits = (id: string) =>
  tmdbFetch<{ cast: Cast[] }>(`/movie/${id}/credits`);

export const getTVCredits = (id: string) =>
  tmdbFetch<{ cast: Cast[] }>(`/tv/${id}/credits`);

export const getMovieVideos = (id: string) =>
  tmdbFetch<{ results: Video[] }>(`/movie/${id}/videos`);

export const getTVVideos = (id: string) =>
  tmdbFetch<{ results: Video[] }>(`/tv/${id}/videos`);

export const getSimilarMovies = (id: string) =>
  tmdbFetch<PageResult<Movie>>(`/movie/${id}/similar`);

export const getSimilarTV = (id: string) =>
  tmdbFetch<PageResult<Movie>>(`/tv/${id}/similar`);

export const getSeasonEpisodes = (tvId: string, seasonNumber: string) =>
  tmdbFetch<{ episodes: Episode[] }>(`/tv/${tvId}/season/${seasonNumber}`);

export const searchMulti = (query: string, page = "1") =>
  tmdbFetch<PageResult<Movie>>("/search/multi", { query, page });

export type TmdbMediaType = "movie" | "tv";

const normalizeTitle = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const releaseYear = (movie: Movie, mediaType: TmdbMediaType) =>
  (mediaType === "tv" ? movie.first_air_date : movie.release_date)?.slice(0, 4);

/** Select only an unambiguous result of the requested media type. */
export const matchTmdbResult = (
  results: Movie[],
  title: string,
  mediaType: TmdbMediaType,
  year?: string,
): Movie | undefined => {
  const target = normalizeTitle(title);
  if (!target) return undefined;

  const candidates = results.filter((result) => {
    if (result.media_type !== mediaType) return false;
    const names = mediaType === "tv"
      ? [result.name, result.original_name]
      : [result.title, result.original_title];
    return names.some((name) => name && normalizeTitle(name) === target);
  });

  if (year) {
    const matchingYear = candidates.filter((candidate) => releaseYear(candidate, mediaType) === year);
    if (matchingYear.length === 1) return matchingYear[0];
    if (matchingYear.length > 1) return undefined;
    if (candidates.some((candidate) => releaseYear(candidate, mediaType))) return undefined;
  }

  return candidates.length === 1 ? candidates[0] : undefined;
};

export const findTmdbMatch = async (
  title: string,
  mediaType: TmdbMediaType,
  year?: string,
): Promise<Movie | null> => {
  const response = await searchMulti(title);
  return matchTmdbResult(response.results || [], title, mediaType, year) ?? null;
};

export const GENRE_MAP: Record<string, string> = {
  action: "28",
  comedy: "35",
  drama: "18",
  horror: "27",
  romance: "10749",
  "sci-fi": "878",
  animation: "16",
  documentary: "99",
  kids: "10751",
  thriller: "53",
};
