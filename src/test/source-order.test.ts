import { describe, expect, it } from "vitest";
import { getSourcePriorityCandidates } from "@/services/plexhd";

describe("getSourcePriorityCandidates", () => {
  it("prefers the proxied URL on native Android so the Capacitor WebView does not hit the raw direct source first", () => {
    const candidates = getSourcePriorityCandidates(
      { url: "https://proxy.example/stream.m3u8", directUrl: "https://direct.example/stream.m3u8" },
      true,
    );

    expect(candidates).toEqual([
      "https://proxy.example/stream.m3u8",
      "https://direct.example/stream.m3u8",
    ]);
  });

  it("keeps the direct URL first on web where the browser can use it without the app WebView restrictions", () => {
    const candidates = getSourcePriorityCandidates(
      { url: "https://proxy.example/stream.m3u8", directUrl: "https://direct.example/stream.m3u8" },
      false,
    );

    expect(candidates).toEqual([
      "https://direct.example/stream.m3u8",
      "https://proxy.example/stream.m3u8",
    ]);
  });
});
