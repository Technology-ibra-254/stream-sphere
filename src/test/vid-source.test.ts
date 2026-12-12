import { describe, expect, it } from "vitest";
import {
  getStartupStreamIndex,
  isFreshDirectUrl,
  normalizeVidSource,
  vidSourceParams,
} from "@/services/plexhd";

describe("vidSourceParams", () => {
  it("sends only the SubjectId and optional episode coordinates", () => {
    expect(vidSourceParams("subject-123", 2, 7)).toEqual({
      id: "subject-123",
      sea: 2,
      eps: 7,
    });
  });
});

describe("normalizeVidSource", () => {
  it("uses the backend-provided stream and download URLs directly", () => {
    const streamUrl = "https://api.example.test/p?u=stream";
    const downloadUrl = "https://api.example.test/p?u=download&dl=1";
    const result = normalizeVidSource({
      quality: "720p",
      resolution: 720,
      size: 134845714,
      streamUrl,
      downloadUrl,
      format: "mp4",
    });

    expect(result.stream).toHaveLength(1);
    expect(result.stream[0]).toMatchObject({
      quality: 720,
      sizeBytes: 134845714,
      url: streamUrl,
      downloadUrl,
    });
    expect(result.stream[0].url).not.toContain("streaming-proxy");
    expect(result.stream[0].downloadUrl).not.toContain("download-proxy");
  });

  it("normalizes each source when the endpoint returns a stream list", () => {
    const result = normalizeVidSource({
      stream: [{
        quality: 480,
        streamUrl: "https://api.example.test/stream",
        downloadUrl: "https://api.example.test/download",
      }],
      caption: [{ lan: "en", url: "https://api.example.test/subtitle" }],
    });

    expect(result.stream[0].url).toBe("https://api.example.test/stream");
    expect(result.stream[0].downloadUrl).toBe("https://api.example.test/download");
    expect(result.caption[0].lanName).toBe("en");
  });
});

describe("isFreshDirectUrl", () => {
  it("checks expiry inside the backend playback URL", () => {
    const expiredSource = new URL("https://cdn.example.test/video.mp4");
    expiredSource.searchParams.set("t", String(Math.floor(Date.now() / 1000) - 24 * 60 * 60));
    const streamUrl = new URL("https://api.example.test/p");
    streamUrl.searchParams.set("u", expiredSource.toString());

    expect(isFreshDirectUrl(streamUrl.toString())).toBe(false);
  });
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
