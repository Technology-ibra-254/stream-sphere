import { describe, expect, it } from "vitest";
import { getSourcePriorityCandidates } from "@/services/plexhd";
import { directProxyUrl } from "@/services/plexhd-direct";

describe("getSourcePriorityCandidates", () => {
  it("uses the dedicated media proxy before the raw source on native Android", () => {
    const directUrl = "https://direct.example/stream.m3u8";
    const candidates = getSourcePriorityCandidates(
      { url: "https://project.supabase.co/functions/v1/plexhd-proxy?action=stream", directUrl },
      true,
    );

    expect(candidates).toEqual([
      directProxyUrl(directUrl),
      directUrl,
    ]);
  });

  it("keeps the raw source first on web and uses the dedicated media proxy as fallback", () => {
    const directUrl = "https://direct.example/stream.m3u8";
    const candidates = getSourcePriorityCandidates(
      { url: "https://project.supabase.co/functions/v1/plexhd-proxy?action=stream", directUrl },
      false,
    );

    expect(candidates).toEqual([
      directUrl,
      directProxyUrl(directUrl),
    ]);
  });

  it("never uses a Supabase Edge Function as a binary media fallback", () => {
    expect(getSourcePriorityCandidates({
      url: "https://project.supabase.co/functions/v1/plexhd-proxy?action=stream",
    }, true)).toEqual([]);
  });
});
