import type { Competency } from "@learncoreskills/competency-model";
import { describe, expect, it } from "vitest";

import { computeCompetencyMastery } from "../src/competency-mastery.js";
import { makeSignals } from "./helpers.js";

const competency: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  level: 1,
  tierCount: 5,
  prerequisiteIds: [],
};

describe("computeCompetencyMastery", () => {
  it("averages unattempted tiers as 0%, not excluding them", () => {
    const signals = [
      ...makeSignals({ competencyId: competency.id, tier: 1, count: 10, correct: 10 }),
      ...makeSignals({ competencyId: competency.id, tier: 2, count: 10, correct: 10 }),
      // tiers 3, 4, 5: zero signals
    ];
    const result = computeCompetencyMastery(signals, competency);
    expect(result.percentage).toBe(40); // (100 + 100 + 0 + 0 + 0) / 5
    expect(result.tiers).toHaveLength(5);
    expect(result.tiers.map((t) => t.tier)).toEqual([1, 2, 3, 4, 5]);
  });

  it("reports 0% (not undefined/NaN) when there are zero attempts at all", () => {
    const result = computeCompetencyMastery([], competency);
    expect(result.percentage).toBe(0);
    expect(result.tiers.every((t) => t.percentage === "not-started")).toBe(true);
  });

  it("reaches 100% only when every tier independently meets the threshold", () => {
    const signals = [1, 2, 3, 4, 5].flatMap((tier) =>
      makeSignals({ competencyId: competency.id, tier, count: 10, correct: 10 }),
    );
    const result = computeCompetencyMastery(signals, competency);
    expect(result.percentage).toBe(100);
    expect(result.tiers.every((t) => t.mastered)).toBe(true);
  });

  it("is deterministic: repeated calls with the same signals return a deep-equal result", () => {
    const signals = makeSignals({ competencyId: competency.id, tier: 1, count: 10, correct: 7 });
    const a = computeCompetencyMastery(signals, competency);
    const b = computeCompetencyMastery(signals, competency);
    expect(a).toEqual(b);
  });
});
