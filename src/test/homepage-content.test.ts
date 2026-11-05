import { describe, expect, it } from "vitest";
import { isSafeForHomepage } from "@/lib/homepage-content";
import type { PlexHDSearchItem } from "@/services/plexhd";

const item = (overrides: Partial<PlexHDSearchItem> = {}): PlexHDSearchItem => ({
  subjectId: "1",
  type: 1,
  title: "A family adventure",
  detailPath: "/movie/1",
  ...overrides,
});

describe("isSafeForHomepage", () => {
  it("keeps ordinary titles", () => {
    expect(isSafeForHomepage(item())).toBe(true);
  });

  it("filters catalog items flagged as adult or containing nudity", () => {
    expect(isSafeForHomepage(item({ adult: true }))).toBe(false);
    expect(isSafeForHomepage(item({ contains_nudity: "yes" }))).toBe(false);
  });

  it("filters explicit titles, genres, and tags", () => {
    expect(isSafeForHomepage(item({ title: "An erotic thriller" }))).toBe(false);
    expect(isSafeForHomepage(item({ genre: "Drama, Adult" }))).toBe(false);
    expect(isSafeForHomepage(item({ tags: ["nudity"] }))).toBe(false);
  });
});
