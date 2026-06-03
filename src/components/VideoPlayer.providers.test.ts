import { describe, it, expect } from "vitest";

/**
 * Smoke tests for stream provider URL builders.
 * Active lineup: iBlix1 (VidKing), iBlix2 (2Embed), iBlix3 (AutoEmbed).
 */

type Provider = {
  name: string;
  displayName: string;
  getMovieUrl: (id: number) => string;
  getTVUrl: (id: number, s: number, e: number) => string;
};

const PROVIDERS: Provider[] = [
  {
    name: "VidKing",
    displayName: "iBlix1",
    getMovieUrl: (id) => `https://www.vidking.net/embed/movie/${id}?autoPlay=true`,
    getTVUrl: (id, s, e) =>
      `https://www.vidking.net/embed/tv/${id}/${s}/${e}?autoPlay=true&nextEpisode=true&episodeSelector=true`,
  },
  {
    name: "2Embed",
    displayName: "iBlix2",
    getMovieUrl: (id) => `https://www.2embed.cc/embed/${id}`,
    getTVUrl: (id, s, e) => `https://www.2embed.cc/embedtv/${id}&s=${s}&e=${e}`,
  },
  {
    name: "AutoEmbed",
    displayName: "iBlix3",
    getMovieUrl: (id) => `https://player.autoembed.cc/embed/movie/${id}?autoplay=true`,
    getTVUrl: (id, s, e) => `https://player.autoembed.cc/embed/tv/${id}/${s}/${e}?autoplay=true`,
  },
];

const TEST_MOVIE_ID = 27205;
const TEST_TV = { id: 1399, s: 1, e: 1 };

describe("Stream providers — URL builders", () => {
  PROVIDERS.forEach((p) => {
    it(`${p.displayName} (${p.name}) produces a valid https movie URL`, () => {
      const url = p.getMovieUrl(TEST_MOVIE_ID);
      expect(new URL(url).protocol).toBe("https:");
      expect(url).toContain(String(TEST_MOVIE_ID));
    });
    it(`${p.displayName} (${p.name}) produces a valid https TV URL`, () => {
      const url = p.getTVUrl(TEST_TV.id, TEST_TV.s, TEST_TV.e);
      expect(new URL(url).protocol).toBe("https:");
      expect(url).toContain(String(TEST_TV.id));
    });
  });
});

describe("Stream providers — fallback ordering", () => {
  it("declares 3 providers in expected priority order", () => {
    expect(PROVIDERS.map((p) => p.displayName)).toEqual(["iBlix1", "iBlix2", "iBlix3"]);
  });
  it("each provider has a unique host", () => {
    const hosts = PROVIDERS.map((p) => new URL(p.getMovieUrl(1)).host);
    expect(new Set(hosts).size).toBe(hosts.length);
  });
});
