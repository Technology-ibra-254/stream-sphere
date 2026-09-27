import { describe, expect, it } from "vitest";
import { DAILY_QUESTIONS, getDailyQuestion, getNairobiQuizDate } from "../../supabase/functions/daily-quiz/questions";

describe("daily quiz schedule", () => {
  it("uses the Nairobi calendar date for the daily reset", () => {
    expect(getNairobiQuizDate(new Date("2026-09-27T20:59:00.000Z"))).toBe("2026-09-27");
    expect(getNairobiQuizDate(new Date("2026-09-27T21:00:00.000Z"))).toBe("2026-09-28");
  });

  it("returns the same server-owned question for a given Nairobi date", () => {
    const first = getDailyQuestion(new Date("2026-09-27T08:00:00.000Z"));
    const later = getDailyQuestion(new Date("2026-09-27T20:59:00.000Z"));

    expect(first).toEqual(later);
    expect(first.options).toHaveLength(4);
    expect(first.correctOption).toBeGreaterThanOrEqual(0);
    expect(first.correctOption).toBeLessThan(first.options.length);
    expect(DAILY_QUESTIONS.length).toBeGreaterThan(1);
  });
});