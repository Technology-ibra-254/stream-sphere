import { describe, expect, it } from "vitest";
import { isValidReferralCode } from "@/lib/referral";

describe("referral invite code validation", () => {
  it("accepts UUID invite codes and rejects malformed values", () => {
    expect(isValidReferralCode("7c602741-b640-4647-a4a8-f2852381a4ba")).toBe(true);
    expect(isValidReferralCode("not-a-code")).toBe(false);
    expect(isValidReferralCode("https://example.com/?ref=code")).toBe(false);
  });
});