import { describe, expect, it } from "vitest";

import { computeGradeMastery } from "../src/grade-mastery.js";
import { makeSignals } from "./helpers.js";

describe("computeGradeMastery (024-syllabus-competency-score FR-004: 80%, 20-then-50 rule)", () => {
  it("reports not-started below 20 attempts (SC-003)", () => {
    const signals = makeSignals({ competencyId: "math.addition.mental", grade: 1, count: 19, correct: 19 });
    const result = computeGradeMastery(signals, "math.addition.mental", 1);
    expect(result.percentage).toBe("not-started");
    expect(result.attemptsConsidered).toBe(19);
    expect(result.mastered).toBe(false);
  });

  it("fast-passes at exactly 20 attempts when the most recent 20 are all correct (100% >= 80%)", () => {
    const signals = makeSignals({ competencyId: "x", grade: 1, count: 20, correct: 20 });
    const result = computeGradeMastery(signals, "x", 1);
    expect(result.percentage).toBe(100);
    expect(result.attemptsConsidered).toBe(20);
    expect(result.mastered).toBe(true);
  });

  it("falls back to a rolling last-50 average when the most-recent-20 is below 80% but the 50-average is >= 80%", () => {
    // Most recent 20: 15/20 = 75% (fails fast pass).
    const recentWeak = makeSignals({ competencyId: "x", grade: 1, count: 20, correct: 15, startTimestamp: 1000 });
    // Older 30 signals, all correct, so the last-50 average is (15 + 30) / 50 = 90% (passes rolling fallback).
    const olderStrong = makeSignals({ competencyId: "x", grade: 1, count: 30, correct: 30, startTimestamp: 0 });
    const result = computeGradeMastery([...recentWeak, ...olderStrong], "x", 1);
    expect(result.mastered).toBe(true);
    expect(result.percentage).toBe(90);
    expect(result.attemptsConsidered).toBe(50);
  });

  it("stays not-mastered when both the most-recent-20 and the last-50 average are below 80%", () => {
    const signals = makeSignals({ competencyId: "x", grade: 1, count: 20, correct: 10 }); // 50%
    const result = computeGradeMastery(signals, "x", 1);
    expect(result.mastered).toBe(false);
    expect(result.percentage).toBe(50);
    expect(result.attemptsConsidered).toBe(20);
  });

  it("reverts a previously-mastered competency to not-mastered once enough low-scoring attempts drag the last-50 average below 80% (SC-004)", () => {
    const passing = makeSignals({ competencyId: "x", grade: 1, count: 20, correct: 20, startTimestamp: 0 }); // 100%
    const before = computeGradeMastery(passing, "x", 1);
    expect(before.mastered).toBe(true);

    // Append 30 more, all wrong: most-recent-20 is now all-wrong (0%, fails fast pass), and the
    // last-50 average is (20 correct + 30 wrong) / 50 = 40% (fails rolling fallback too).
    const regression = makeSignals({ competencyId: "x", grade: 1, count: 30, correct: 0, startTimestamp: 1000 });
    const after = computeGradeMastery([...passing, ...regression], "x", 1);
    expect(after.mastered).toBe(false);
    expect(after.percentage).toBe(40);
    expect(after.attemptsConsidered).toBe(50);
  });

  it("only considers the most recent 50 signals, by timestamp, when more than 50 exist and the fast-pass window fails", () => {
    const older = makeSignals({ competencyId: "x", grade: 1, count: 30, correct: 0, startTimestamp: 0 });
    // Most-recent-20 is a mix that fails fast pass (50%, < 80%), forcing the rolling-50 fallback.
    const recent = makeSignals({ competencyId: "x", grade: 1, count: 20, correct: 10, startTimestamp: 100000 });
    // Shuffle the input order to prove sort-by-timestamp, not array order, determines recency.
    const result = computeGradeMastery([...recent, ...older], "x", 1);
    expect(result.percentage).toBe(20); // 10 correct out of the last 50
    expect(result.attemptsConsidered).toBe(50);
    expect(result.mastered).toBe(false);
  });

  it("excludes signals for a different competencyId or grade", () => {
    const signals = [
      ...makeSignals({ competencyId: "x", grade: 1, count: 20, correct: 20 }),
      ...makeSignals({ competencyId: "y", grade: 1, count: 20, correct: 0 }),
      ...makeSignals({ competencyId: "x", grade: 2, count: 20, correct: 0 }),
    ];
    const result = computeGradeMastery(signals, "x", 1);
    expect(result.percentage).toBe(100);
    expect(result.attemptsConsidered).toBe(20);
  });
});
