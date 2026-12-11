import { describe, expect, it } from "vitest";
import { hasSpotlightArtwork, interleaveFilmsAndShows } from "./spotlight-content";

describe("Spotlight content", () => {
  it("only keeps upcoming titles that have poster or backdrop artwork", () => {
    expect(hasSpotlightArtwork({ backdrop_path: "/backdrop.jpg", poster_path: null })).toBe(true);
    expect(hasSpotlightArtwork({ backdrop_path: null, poster_path: "/poster.jpg" })).toBe(true);
    expect(hasSpotlightArtwork({ backdrop_path: null, poster_path: null })).toBe(false);
  });

  it("interleaves films and shows without duplicate entries", () => {
    const mixed = interleaveFilmsAndShows(
      [{ type: 1, detailPath: "movie-a" }, { type: 1, detailPath: "movie-b" }],
      [{ type: 2, detailPath: "show-a" }, { type: 2, detailPath: "show-b" }],
    );
    expect(mixed.map((item) => item.detailPath)).toEqual([
      "movie-a",
      "show-a",
      "movie-b",
      "show-b",
    ]);
  });
});
