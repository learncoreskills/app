import { describe, expect, it } from "vitest";

import { computeGradeMastery } from "../src/grade-mastery.js";
import { makeSignals } from "./helpers.js";

describe("computeGradeMastery", () => {
  it("reports not-started below 5 attempts", () => {
    const signals = makeSignals({ competencyId: "math.addition.mental", grade: 1, count: 4, correct: 4 });
    const result = computeGradeMastery(signals, "math.addition.mental", 1);
    expect(result.percentage).toBe("not-started");
    expect(result.attemptsConsidered).toBe(4);
    expect(result.mastered).toBe(false);
  });

  it("reports a numeric percentage and mastered=true at the 90% threshold with 10 attempts", () => {
    const signals = makeSignals({ competencyId: "math.addition.mental", grade: 1, count: 10, correct: 9 });
    const result = computeGradeMastery(signals, "math.addition.mental", 1);
    expect(result.percentage).toBe(90);
    expect(result.attemptsConsidered).toBe(10);
    expect(result.mastered).toBe(true);
  });

  it("reports a numeric percentage at exactly 5 attempts (the boundary)", () => {
    const signals = makeSignals({ competencyId: "x", grade: 1, count: 5, correct: 3 });
    const result = computeGradeMastery(signals, "x", 1);
    expect(result.percentage).toBe(60);
    expect(result.mastered).toBe(false);
  });

  it("considers all 20 signals when 20 exist, not only the most recent 10 (016-advancement-report-table AS-1)", () => {
    const older = makeSignals({ competencyId: "x", grade: 1, count: 10, correct: 0, startTimestamp: 0 });
    const recent = makeSignals({ competencyId: "x", grade: 1, count: 10, correct: 10, startTimestamp: 100000 });
    const result = computeGradeMastery([...recent, ...older], "x", 1);
    expect(result.percentage).toBe(50); // 10 correct of 20 considered
    expect(result.attemptsConsidered).toBe(20);
  });

  it("only considers the most recent 50 signals, by timestamp, when more than 50 exist (016-advancement-report-table AS-2)", () => {
    const older = makeSignals({ competencyId: "x", grade: 1, count: 10, correct: 0, startTimestamp: 0 });
    const recent = makeSignals({ competencyId: "x", grade: 1, count: 50, correct: 50, startTimestamp: 100000 });
    // Shuffle the input order to prove sort-by-timestamp, not array order, determines recency.
    const result = computeGradeMastery([...recent, ...older], "x", 1);
    expect(result.percentage).toBe(100);
    expect(result.attemptsConsidered).toBe(50);
  });

  it("excludes signals for a different competencyId or grade", () => {
    const signals = [
      ...makeSignals({ competencyId: "x", grade: 1, count: 5, correct: 5 }),
      ...makeSignals({ competencyId: "y", grade: 1, count: 5, correct: 0 }),
      ...makeSignals({ competencyId: "x", grade: 2, count: 5, correct: 0 }),
    ];
    const result = computeGradeMastery(signals, "x", 1);
    expect(result.percentage).toBe(100);
    expect(result.attemptsConsidered).toBe(5);
  });
});
