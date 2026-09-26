import { describe, expect, it } from "vitest";
import { isDesignatedAdmin } from "@/lib/admin";

describe("isDesignatedAdmin", () => {
  it("matches only the configured admin email, case-insensitively", () => {
    expect(isDesignatedAdmin("iblix.app@gmail.com")).toBe(true);
    expect(isDesignatedAdmin(" IBLIX.APP@GMAIL.COM ")).toBe(true);
    expect(isDesignatedAdmin("someone@gmail.com")).toBe(false);
    expect(isDesignatedAdmin(null)).toBe(false);
  });
});