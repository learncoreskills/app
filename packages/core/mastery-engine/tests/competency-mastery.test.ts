import type { Competency } from "@learncoreskills/competency-model";
import { describe, expect, it } from "vitest";

import { computeCompetencyMastery } from "../src/competency-mastery.js";
import { makeSignals } from "./helpers.js";

const competency: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: [],
};

describe("computeCompetencyMastery", () => {
  it("averages unattempted grades as 0%, not excluding them", () => {
    const signals = [
      ...makeSignals({ competencyId: competency.id, grade: 1, count: 20, correct: 20 }),
      ...makeSignals({ competencyId: competency.id, grade: 2, count: 20, correct: 20 }),
      // grades 3, 4, 5: zero signals
    ];
    const result = computeCompetencyMastery(signals, competency);
    expect(result.percentage).toBe(40); // (100 + 100 + 0 + 0 + 0) / 5
    expect(result.grades).toHaveLength(5);
    expect(result.grades.map((g) => g.grade)).toEqual([1, 2, 3, 4, 5]);
  });

  it("reports 0% (not undefined/NaN) when there are zero attempts at all", () => {
    const result = computeCompetencyMastery([], competency);
    expect(result.percentage).toBe(0);
    expect(result.grades.every((g) => g.percentage === "not-started")).toBe(true);
  });

  it("reaches 100% only when every grade independently meets the threshold", () => {
    const signals = [1, 2, 3, 4, 5].flatMap((grade) =>
      makeSignals({ competencyId: competency.id, grade, count: 20, correct: 20 }),
    );
    const result = computeCompetencyMastery(signals, competency);
    expect(result.percentage).toBe(100);
    expect(result.grades.every((g) => g.mastered)).toBe(true);
  });

  it("is deterministic: repeated calls with the same signals return a deep-equal result", () => {
    const signals = makeSignals({ competencyId: competency.id, grade: 1, count: 20, correct: 14 });
    const a = computeCompetencyMastery(signals, competency);
    const b = computeCompetencyMastery(signals, competency);
    expect(a).toEqual(b);
  });
});
