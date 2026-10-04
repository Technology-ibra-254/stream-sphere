import { describe, expect, it } from "vitest";
import { matchTmdbResult, type Movie } from "@/lib/tmdb";

const result = (values: Partial<Movie> & Pick<Movie, "id">) => ({
  poster_path: null,
  backdrop_path: null,
  overview: "",
  vote_average: 0,
  genre_ids: [],
  ...values,
}) as Movie;

describe("matchTmdbResult", () => {
  it("only matches the requested media type and normalized title", () => {
    const movie = result({ id: 1, title: "The Office", media_type: "movie" });
    const tv = result({ id: 2, name: "The Office", media_type: "tv" });

    expect(matchTmdbResult([movie, tv], "the-office", "tv")).toBe(tv);
    expect(matchTmdbResult([movie], "The Office", "tv")).toBeUndefined();
  });

  it("uses year to distinguish same-title series", () => {
    const oldSeries = result({ id: 3, name: "The Office", first_air_date: "2001-07-09", media_type: "tv" });
    const newerSeries = result({ id: 4, name: "The Office", first_air_date: "2005-03-24", media_type: "tv" });

    expect(matchTmdbResult([oldSeries, newerSeries], "The Office", "tv", "2005")).toBe(newerSeries);
    expect(matchTmdbResult([oldSeries, newerSeries], "The Office", "tv")).toBeUndefined();
  });

  it("does not choose the first approximate or unrelated title", () => {
    const resultWithDifferentTitle = result({ id: 5, name: "Office Space", media_type: "tv" });

    expect(matchTmdbResult([resultWithDifferentTitle], "The Office", "tv")).toBeUndefined();
  });

  it("accepts the API's original title when it exactly matches", () => {
    const tv = result({ id: 6, name: "", original_name: "The Office", media_type: "tv" });

    expect(matchTmdbResult([tv], "The Office", "tv")).toBe(tv);
  });
});