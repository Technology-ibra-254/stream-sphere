import { describe, expect, it } from "vitest";
import { buildEmailInviteUrl, buildInviteUrl, isValidReferralCode } from "@/lib/referral";

describe("referral invite code validation", () => {
  it("accepts UUID invite codes and rejects malformed values", () => {
    expect(isValidReferralCode("7c602741-b640-4647-a4a8-f2852381a4ba")).toBe(true);
    expect(isValidReferralCode("not-a-code")).toBe(false);
    expect(isValidReferralCode("https://example.com/?ref=code")).toBe(false);
  });

  describe("buildInviteUrl", () => {
    it("builds a copyable production invite URL with the referral code", () => {
      expect(buildInviteUrl("7c602741-b640-4647-a4a8-f2852381a4ba")).toBe(
        "https://www.iblix.app/profile?view=signup&ref=7c602741-b640-4647-a4a8-f2852381a4ba",
      );
    });

    it("does not create invite links from invalid codes", () => {
      expect(buildInviteUrl("bad-code")).toBe("");
    });

    it("creates an email draft URL with the recipient and referral link", () => {
      const inviteUrl = buildInviteUrl("7c602741-b640-4647-a4a8-f2852381a4ba");
      const emailUrl = buildEmailInviteUrl("friend@example.com", inviteUrl);
      const parsed = new URL(emailUrl);

      expect(parsed.protocol).toBe("mailto:");
      expect(decodeURIComponent(parsed.pathname)).toBe("friend@example.com");
      expect(parsed.searchParams.get("subject")).toBe("Join me on iBlix");
      expect(parsed.searchParams.get("body")).toContain(inviteUrl);
    });

    it("rejects invalid recipient addresses", () => {
      expect(buildEmailInviteUrl("not-an-email", "https://www.iblix.app/profile")).toBe("");
    });
  });
});