// Backup streaming providers used automatically when the primary iBlix
// source (PlexHD) is unavailable or rate-limited. All providers accept a
// TMDB id directly, so no title resolution is required — the fallback works
// even when the primary API is completely down.
//
// The player tries these in order; if an iframe fails to load in time or
// the user picks "Next server", it advances to the next one. Names are
// rebranded to keep the iBlix identity consistent with the rest of the app.
export interface FallbackProviderArgs {
  tmdbId: number;
  type: "movie" | "tv";
  season?: number;
  episode?: number;
}

export interface FallbackProvider {
  id: string;
  name: string;
  /** Rough hint shown under the picker — helps users pick a working source faster. */
  hint?: string;
  buildUrl(args: FallbackProviderArgs): string;
}

const s = (n?: number) => (n && n > 0 ? n : 1);

export const FALLBACK_PROVIDERS: FallbackProvider[] = [
  {
    id: "iblix-b1",
    name: "iBlix B1",
    hint: "Fast · HD",
    buildUrl: ({ tmdbId, type, season, episode }) =>
      type === "movie"
        ? `https://vidsrc.to/embed/movie/${tmdbId}`
        : `https://vidsrc.to/embed/tv/${tmdbId}/${s(season)}/${s(episode)}`,
  },
  {
    id: "iblix-b2",
    name: "iBlix B2",
    hint: "Multi-audio",
    buildUrl: ({ tmdbId, type, season, episode }) =>
      type === "movie"
        ? `https://vidsrc.cc/v2/embed/movie/${tmdbId}?autoPlay=true`
        : `https://vidsrc.cc/v2/embed/tv/${tmdbId}/${s(season)}/${s(episode)}?autoPlay=true`,
  },
  {
    id: "iblix-b3",
    name: "iBlix B3",
    hint: "Backup mirror",
    buildUrl: ({ tmdbId, type, season, episode }) =>
      type === "movie"
        ? `https://vidlink.pro/movie/${tmdbId}?autoplay=true&title=false`
        : `https://vidlink.pro/tv/${tmdbId}/${s(season)}/${s(episode)}?autoplay=true&title=false`,
  },
  {
    id: "iblix-b4",
    name: "iBlix B4",
    hint: "Legacy",
    buildUrl: ({ tmdbId, type, season, episode }) =>
      type === "movie"
        ? `https://www.2embed.cc/embed/${tmdbId}`
        : `https://www.2embed.cc/embedtv/${tmdbId}&s=${s(season)}&e=${s(episode)}`,
  },
  {
    id: "iblix-b5",
    name: "iBlix B5",
    hint: "EU mirror",
    buildUrl: ({ tmdbId, type, season, episode }) =>
      type === "movie"
        ? `https://embed.su/embed/movie/${tmdbId}`
        : `https://embed.su/embed/tv/${tmdbId}/${s(season)}/${s(episode)}`,
  },
];
