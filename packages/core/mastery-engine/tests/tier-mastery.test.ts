import { describe, expect, it } from "vitest";

import { computeTierMastery } from "../src/tier-mastery.js";
import { makeSignals } from "./helpers.js";

describe("computeTierMastery", () => {
  it("reports not-started below 5 attempts", () => {
    const signals = makeSignals({ competencyId: "math.addition.mental", tier: 1, count: 4, correct: 4 });
    const result = computeTierMastery(signals, "math.addition.mental", 1);
    expect(result.percentage).toBe("not-started");
    expect(result.attemptsConsidered).toBe(4);
    expect(result.mastered).toBe(false);
  });

  it("reports a numeric percentage and mastered=true at the 90% threshold with 10 attempts", () => {
    const signals = makeSignals({ competencyId: "math.addition.mental", tier: 1, count: 10, correct: 9 });
    const result = computeTierMastery(signals, "math.addition.mental", 1);
    expect(result.percentage).toBe(90);
    expect(result.attemptsConsidered).toBe(10);
    expect(result.mastered).toBe(true);
  });

  it("reports a numeric percentage at exactly 5 attempts (the boundary)", () => {
    const signals = makeSignals({ competencyId: "x", tier: 1, count: 5, correct: 3 });
    const result = computeTierMastery(signals, "x", 1);
    expect(result.percentage).toBe(60);
    expect(result.mastered).toBe(false);
  });

  it("only considers the most recent 10 signals, by timestamp, when more than 10 exist", () => {
    const older = makeSignals({ competencyId: "x", tier: 1, count: 10, correct: 0, startTimestamp: 0 });
    const recent = makeSignals({ competencyId: "x", tier: 1, count: 10, correct: 10, startTimestamp: 100000 });
    // Shuffle the input order to prove sort-by-timestamp, not array order, determines recency.
    const result = computeTierMastery([...recent, ...older], "x", 1);
    expect(result.percentage).toBe(100);
    expect(result.attemptsConsidered).toBe(10);
  });

  it("excludes signals for a different competencyId or tier", () => {
    const signals = [
      ...makeSignals({ competencyId: "x", tier: 1, count: 5, correct: 5 }),
      ...makeSignals({ competencyId: "y", tier: 1, count: 5, correct: 0 }),
      ...makeSignals({ competencyId: "x", tier: 2, count: 5, correct: 0 }),
    ];
    const result = computeTierMastery(signals, "x", 1);
    expect(result.percentage).toBe(100);
    expect(result.attemptsConsidered).toBe(5);
  });
});
