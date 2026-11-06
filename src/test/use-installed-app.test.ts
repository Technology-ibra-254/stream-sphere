import { describe, expect, it } from "vitest";
import { isMobileDevice } from "@/hooks/use-installed-app";

describe("isMobileDevice", () => {
  it("allows desktop browser user agents", () => {
    expect(isMobileDevice(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36",
      "Win32",
      0,
      false,
    )).toBe(false);
  });

  it("requires the installed app for mobile browser user agents", () => {
    expect(isMobileDevice(
      "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36",
      "Linux armv8l",
      5,
      true,
    )).toBe(true);
  });

  it("recognizes iPads that use desktop-style user agents", () => {
    expect(isMobileDevice(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15",
      "MacIntel",
      5,
      undefined,
    )).toBe(true);
  });
});
