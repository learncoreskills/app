import type { Competency } from "@learncoreskills/competency-model";
import { describe, expect, it } from "vitest";

import { deriveTopicGrade } from "../src/topic-grade.js";
import { makeSignals } from "./helpers.js";

const graduatedCompetency: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: [],
};

const otherGraduatedCompetency: Competency = {
  ...graduatedCompetency,
  id: "math.multiplication.mental",
};

const baselineCompetency: Competency = {
  id: "math.baseline.shapes",
  nameKey: "competency.math.baseline.shapes.name",
  descriptionKey: "competency.math.baseline.shapes.description",
  subjectId: "mathematics",
  targetGrade: "P",
  gradeCount: 1,
  prerequisiteIds: [],
};

describe("deriveTopicGrade", () => {
  it("returns the school-grade floor for a never-attempted topic", () => {
    const grade = deriveTopicGrade([], graduatedCompetency, 2);
    expect(grade).toBe(2);
  });

  it("clamps the school-grade floor to gradeCount for a never-attempted topic", () => {
    const grade = deriveTopicGrade([], { ...graduatedCompetency, gradeCount: 3 }, 5);
    expect(grade).toBe(3);
  });

  it("clamps a school-grade floor below 1 (defensive) to 1", () => {
    const grade = deriveTopicGrade([], graduatedCompetency, 0);
    expect(grade).toBe(1);
  });

  it("moves a topic up one grade after a strong session (>= 80%, fast pass)", () => {
    const signals = makeSignals({ competencyId: graduatedCompetency.id, grade: 2, count: 20, correct: 18 });
    const grade = deriveTopicGrade(signals, graduatedCompetency, 2);
    expect(grade).toBe(3);
  });

  it("moves a topic down one grade after a weak session (< 50%)", () => {
    const signals = makeSignals({ competencyId: graduatedCompetency.id, grade: 2, count: 20, correct: 4 });
    const grade = deriveTopicGrade(signals, graduatedCompetency, 2);
    expect(grade).toBe(1);
  });

  it("leaves a topic's grade unchanged after an average session (50-79%)", () => {
    const signals = makeSignals({ competencyId: graduatedCompetency.id, grade: 2, count: 20, correct: 14 });
    const grade = deriveTopicGrade(signals, graduatedCompetency, 2);
    expect(grade).toBe(2);
  });

  it("leaves a topic's grade unchanged when fewer than 20 qualifying attempts exist at the current grade", () => {
    const signals = makeSignals({ competencyId: graduatedCompetency.id, grade: 2, count: 19, correct: 19 });
    const grade = deriveTopicGrade(signals, graduatedCompetency, 2);
    expect(grade).toBe(2);
  });

  it("holds at the ceiling when already at gradeCount and performance is strong", () => {
    const signals = makeSignals({ competencyId: graduatedCompetency.id, grade: 5, count: 20, correct: 20 });
    const grade = deriveTopicGrade(signals, graduatedCompetency, 1);
    expect(grade).toBe(5);
  });

  it("holds at the floor when already at grade 1 and performance is weak", () => {
    const signals = makeSignals({ competencyId: graduatedCompetency.id, grade: 1, count: 20, correct: 2 });
    const grade = deriveTopicGrade(signals, graduatedCompetency, 3);
    expect(grade).toBe(1);
  });

  it("always returns 1 for a single-level (baseline) topic, regardless of signal content", () => {
    const strongSignals = makeSignals({ competencyId: baselineCompetency.id, grade: 1, count: 10, correct: 10 });
    const weakSignals = makeSignals({ competencyId: baselineCompetency.id, grade: 1, count: 10, correct: 0 });
    expect(deriveTopicGrade(strongSignals, baselineCompetency, 5)).toBe(1);
    expect(deriveTopicGrade(weakSignals, baselineCompetency, 5)).toBe(1);
    expect(deriveTopicGrade([], baselineCompetency, 5)).toBe(1);
  });

  it("uses the most-recent-by-timestamp signal's grade, not array order, to find the current grade", () => {
    const older = makeSignals({ competencyId: graduatedCompetency.id, grade: 1, count: 20, correct: 20, startTimestamp: 0 });
    const recent = makeSignals({ competencyId: graduatedCompetency.id, grade: 3, count: 20, correct: 0, startTimestamp: 1000 });
    // Deliberately unsorted input order.
    const grade = deriveTopicGrade([...recent, ...older], graduatedCompetency, 1);
    // lastGrade = 3 (most recent by timestamp); 20 signals at grade 3, all wrong (0%) -> down to 2.
    expect(grade).toBe(2);
  });

  it("resolves two competencies independently from one shared signal log — no cross-contamination", () => {
    const signals = [
      ...makeSignals({ competencyId: graduatedCompetency.id, grade: 2, count: 20, correct: 20 }),
      ...makeSignals({ competencyId: otherGraduatedCompetency.id, grade: 2, count: 20, correct: 2 }),
    ];
    const additionGrade = deriveTopicGrade(signals, graduatedCompetency, 2);
    const multiplicationGrade = deriveTopicGrade(signals, otherGraduatedCompetency, 2);
    expect(additionGrade).toBe(3);
    expect(multiplicationGrade).toBe(1);
  });

  describe("020-number-sense-g1-g5 competencies (each gradeCount > 1, per Constitution Principle III)", () => {
    const numberSenseCompetencies: Competency[] = [
      { ...graduatedCompetency, id: "math.number-sense.counting-range", gradeCount: 4 },
      { ...graduatedCompetency, id: "math.number-sense.skip-counting", gradeCount: 5 },
      { ...graduatedCompetency, id: "math.number-sense.odd-even", gradeCount: 5 },
      { ...graduatedCompetency, id: "math.number-sense.ordinals", gradeCount: 5 },
      { ...graduatedCompetency, id: "math.number-sense.negative-numbers", targetGrade: 4, gradeCount: 5 },
      { ...graduatedCompetency, id: "math.number-sense.primes-factors", targetGrade: 5, gradeCount: 5 },
      { ...graduatedCompetency, id: "math.number-sense.squares", targetGrade: 5, gradeCount: 5 },
      { ...graduatedCompetency, id: "math.number-sense.roman-numerals", targetGrade: 5, gradeCount: 5 },
    ];

    it.each(numberSenseCompetencies)(
      "$id moves up one level on a strong session, down one on a weak one, floored/capped at 1/gradeCount",
      (competency) => {
        const strong = makeSignals({ competencyId: competency.id, grade: 2, count: 20, correct: 18 });
        expect(deriveTopicGrade(strong, competency, 2)).toBe(3);

        const weak = makeSignals({ competencyId: competency.id, grade: 2, count: 20, correct: 2 });
        expect(deriveTopicGrade(weak, competency, 2)).toBe(1);

        const atCeiling = makeSignals({
          competencyId: competency.id,
          grade: competency.gradeCount,
          count: 20,
          correct: 20,
        });
        expect(deriveTopicGrade(atCeiling, competency, competency.gradeCount)).toBe(
          competency.gradeCount,
        );

        const atFloor = makeSignals({ competencyId: competency.id, grade: 1, count: 20, correct: 0 });
        expect(deriveTopicGrade(atFloor, competency, 1)).toBe(1);
      },
    );
  });

  describe("021-place-value-g1-g5 competencies", () => {
    const placeValueCompetencies: Competency[] = [
      { ...graduatedCompetency, id: "math.place-value.understanding", targetGrade: 1, gradeCount: 5 },
      { ...graduatedCompetency, id: "math.place-value.powers-of-ten", targetGrade: 3, gradeCount: 5 },
      { ...graduatedCompetency, id: "math.place-value.rounding", targetGrade: 4, gradeCount: 5 },
      { ...graduatedCompetency, id: "math.place-value.multiply-divide-ten", targetGrade: 5, gradeCount: 5 },
    ];

    it.each(placeValueCompetencies)(
      "$id moves up one level on a strong session, down one on a weak one, floored/capped at 1/gradeCount",
      (competency) => {
        const strong = makeSignals({ competencyId: competency.id, grade: 2, count: 20, correct: 18 });
        expect(deriveTopicGrade(strong, competency, 2)).toBe(3);

        const weak = makeSignals({ competencyId: competency.id, grade: 2, count: 20, correct: 2 });
        expect(deriveTopicGrade(weak, competency, 2)).toBe(1);

        const atCeiling = makeSignals({
          competencyId: competency.id,
          grade: competency.gradeCount,
          count: 20,
          correct: 20,
        });
        expect(deriveTopicGrade(atCeiling, competency, competency.gradeCount)).toBe(
          competency.gradeCount,
        );

        const atFloor = makeSignals({ competencyId: competency.id, grade: 1, count: 20, correct: 0 });
        expect(deriveTopicGrade(atFloor, competency, 1)).toBe(1);
      },
    );
  });
});
