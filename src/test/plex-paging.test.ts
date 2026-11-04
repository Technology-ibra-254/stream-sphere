import { describe, expect, it } from "vitest";
import { isUnvisitedPageParam } from "@/lib/plex-paging";

describe("catalog page cursors", () => {
  it("allows a new next page", () => {
    expect(isUnvisitedPageParam(3, [1, 2])).toBe(true);
  });

  it("stops a pager from returning to a page that was already fetched", () => {
    expect(isUnvisitedPageParam("1", [1, 2])).toBe(false);
  });
});
