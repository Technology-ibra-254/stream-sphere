import { describe, expect, it } from "vitest";
import { getSourcePriorityCandidates, getStartupStreamIndex } from "@/services/plexhd";
import { directProxyUrl } from "@/services/plexhd-direct";

describe("getSourcePriorityCandidates", () => {
  it("tries the raw source before the media proxy on web", () => {
    const rawUrl = "https://direct.example/video.mp4";
    expect(getSourcePriorityCandidates({
      url: "https://project.supabase.co/functions/v1/plexhd-proxy?action=stream",
      directUrl: rawUrl,
    }, false)).toEqual([rawUrl, directProxyUrl(rawUrl)]);
  });

  describe("getStartupStreamIndex", () => {
    it("starts at the highest stream at or below 720p", () => {
      expect(getStartupStreamIndex([
        { quality: 1080 },
        { quality: 720 },
        { quality: 480 },
      ])).toBe(1);
    });

    it("starts with the lowest available quality when all streams exceed 720p", () => {
      expect(getStartupStreamIndex([
        { quality: 2160 },
        { quality: 1080 },
      ])).toBe(1);
    });

    it("starts with the best available quality when every stream is below 720p", () => {
      expect(getStartupStreamIndex([
        { quality: 480 },
        { quality: 360 },
      ])).toBe(0);
    });

    it("returns the default index when no streams are available", () => {
      expect(getStartupStreamIndex([])).toBe(0);
    });
  });

  it("tries the dedicated media proxy before the raw source on native", () => {
    const rawUrl = "https://direct.example/video.mp4";
    expect(getSourcePriorityCandidates({
      url: "https://project.supabase.co/functions/v1/plexhd-proxy?action=stream",
      directUrl: rawUrl,
    }, true)).toEqual([directProxyUrl(rawUrl), rawUrl]);
  });
});
