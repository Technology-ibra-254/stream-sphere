import { describe, expect, it } from "vitest";
import { getSourcePriorityCandidates, getStartupStreamIndex } from "@/services/plexhd";

describe("getSourcePriorityCandidates", () => {
  it("selects the API-provided stream URL for MP4 playback", () => {
    const apiUrl = "https://project.supabase.co/functions/v1/plexhd-proxy?action=stream";
    const candidates = getSourcePriorityCandidates(
      { url: apiUrl, directUrl: "https://direct.example/video.mp4" },
    );

    expect(candidates).toEqual([apiUrl]);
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

  it("selects the API-provided stream URL on web for MP4 sources", () => {
    const directUrl = "https://direct.example/video.mp4";
    const apiUrl = "https://project.supabase.co/functions/v1/plexhd-proxy?action=stream";
    const candidates = getSourcePriorityCandidates(
      { url: apiUrl, directUrl },
    );

    expect(candidates).toEqual([apiUrl]);
  });

  it("uses the raw HLS URL so its playlist segments resolve against the source host", () => {
    const directUrl = "https://direct.example/stream.m3u8?signature=abc";
    const apiUrl = "https://project.supabase.co/functions/v1/plexhd-proxy?action=stream";
    expect(getSourcePriorityCandidates({
      url: apiUrl,
      directUrl,
    })).toEqual([directUrl]);
  });
});
