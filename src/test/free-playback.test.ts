import { describe, expect, it } from "vitest";
import { advanceFreePlayback } from "@/lib/free-playback";

describe("advanceFreePlayback", () => {
  it("counts normal playback and stops at the exact remaining allowance", () => {
    expect(advanceFreePlayback(101, 100, 299.5, 300)).toEqual({
      watchedSeconds: 300,
      reachedLimit: true,
      stopAt: 100.5,
    });
  });

  it("does not count backward seeks as watched time", () => {
    expect(advanceFreePlayback(40, 50, 120, 300)).toEqual({
      watchedSeconds: 120,
      reachedLimit: false,
      stopAt: null,
    });
  });

  it("keeps the allowance exhausted once the limit is reached", () => {
    expect(advanceFreePlayback(200, 200, 300, 300)).toEqual({
      watchedSeconds: 300,
      reachedLimit: true,
      stopAt: 200,
    });
  });

  it("applies the allowance to elapsed playback time at faster playback speeds", () => {
    expect(advanceFreePlayback(101, 100, 299.5, 300, 2)).toEqual({
      watchedSeconds: 300,
      reachedLimit: true,
      stopAt: 101,
    });
  });
});
