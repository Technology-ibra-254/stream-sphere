import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchJsonWithRetry } from "@/services/plexhd";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fetchJsonWithRetry", () => {
  it("retries only a small number of times for transient upstream failures", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: false }), { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const result = await fetchJsonWithRetry<{ ok: boolean }>("https://example.test/api", {}, {
      fetchImpl: fetchMock,
      maxAttempts: 2,
      timeoutMs: 100,
      retryDelayMs: 10,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toEqual({ ok: true });
  });
});
