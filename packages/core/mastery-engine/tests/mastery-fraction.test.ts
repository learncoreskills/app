import type { Competency } from "@learncoreskills/competency-model";
import { describe, expect, it } from "vitest";

import { computeGradeMastery } from "../src/grade-mastery.js";
import { computeMasteryFraction } from "../src/mastery-fraction.js";
import { makeSignals } from "./helpers.js";

function competency(overrides: Partial<Competency> = {}): Competency {
  return {
    id: "c",
    nameKey: "competency.c.name",
    descriptionKey: "competency.c.description",
    subjectId: "mathematics",
    targetGrade: 1,
    gradeCount: 3,
    prerequisiteIds: [],
    scoreInputs: [{ kind: "activity", id: "c" }],
    ...overrides,
  };
}

describe("computeMasteryFraction (048-syllabus-progress-score contracts/mastery-engine.contract.md)", () => {
  it("returns undefined when zero attempts exist at every internal grade", () => {
    const result = computeMasteryFraction([], competency());
    expect(result).toBeUndefined();
  });

  it("returns undefined when every grade has attempts below FAST_PASS_ATTEMPTS (none have started)", () => {
    const signals = [
      ...makeSignals({ competencyId: "c", grade: 1, count: 5, correct: 5 }),
      ...makeSignals({ competencyId: "c", grade: 2, count: 10, correct: 3 }),
    ];
    const result = computeMasteryFraction(signals, competency());
    expect(result).toBeUndefined();
  });

  it("returns the earlier (first-mastered) grade's fraction with status passed, even when a later grade has unmastered attempts", () => {
    const masteredAtGrade1 = makeSignals({ competencyId: "c", grade: 1, count: 20, correct: 20 }); // 100%
    const unmasteredAtGrade2 = makeSignals({ competencyId: "c", grade: 2, count: 20, correct: 10 }); // 50%
    const result = computeMasteryFraction(
      [...masteredAtGrade1, ...unmasteredAtGrade2],
      competency(),
    );

    expect(result?.grade).toBe(1);
    expect(result?.status).toBe("passed");
    expect(result?.correct).toBe(20);
    expect(result?.total).toBe(20);
  });

  it("returns the highest-attempted grade's fraction with status not-yet when never mastered, with attempts at more than one grade", () => {
    const grade1 = makeSignals({ competencyId: "c", grade: 1, count: 20, correct: 10 }); // 50%
    const grade2 = makeSignals({ competencyId: "c", grade: 2, count: 20, correct: 12 }); // 60%
    const result = computeMasteryFraction([...grade1, ...grade2], competency());

    expect(result?.grade).toBe(2);
    expect(result?.status).toBe("not-yet");
    expect(result?.correct).toBe(12);
    expect(result?.total).toBe(20);
  });

  it("returns correct/total as exact integers matching computeGradeMastery's attemptsConsidered/percentage for the selected grade", () => {
    const signals = makeSignals({ competencyId: "c", grade: 2, count: 20, correct: 17 }); // 85%
    const comp = competency();
    const expected = computeGradeMastery(signals, "c", 2);

    const result = computeMasteryFraction(signals, comp);

    expect(result?.grade).toBe(2);
    expect(result?.total).toBe(expected.attemptsConsidered);
    expect(result?.correct).toBe(
      Math.round(((expected.percentage as number) / 100) * expected.attemptsConsidered),
    );
    expect(Number.isInteger(result?.correct)).toBe(true);
    expect(Number.isInteger(result?.total)).toBe(true);
  });
});
