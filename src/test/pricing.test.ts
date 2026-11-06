import { describe, expect, it } from "vitest";
import { getPlan, planLabel, PREMIUM_PLANS } from "@/lib/pricing";

describe("Premium plans", () => {
  it("starts at 60 KES and no longer offers the 35 KES weekly plan", () => {
    expect(Math.min(...PREMIUM_PLANS.map((plan) => plan.priceKes))).toBe(60);
    expect(PREMIUM_PLANS.some((plan) => plan.id === "premium_weekly")).toBe(false);
  });

  it("retains lookup support for existing weekly subscriptions", () => {
    expect(getPlan("premium_weekly")).toMatchObject({
      priceKes: 35,
      durationDays: 7,
      label: "1 Week",
    });
    expect(planLabel("premium_weekly")).toBe("Premium 1 Week");
  });
});
