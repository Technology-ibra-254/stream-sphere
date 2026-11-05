import { describe, expect, it } from "vitest";
import { getPlan, planLabel } from "@/lib/pricing";

describe("weekly Premium plan", () => {
  it("offers seven days of access for 35 KES", () => {
    expect(getPlan("premium_weekly")).toMatchObject({
      priceKes: 35,
      durationDays: 7,
      label: "1 Week",
    });
    expect(planLabel("premium_weekly")).toBe("Premium 1 Week");
  });
});
