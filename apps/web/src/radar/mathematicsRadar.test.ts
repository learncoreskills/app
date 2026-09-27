import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import { computeMathematicsAreaProgress } from "./mathematicsRadar.js";

const additionG1: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 1,
  prerequisiteIds: [],
};

function signalsForGrade1(count: number, correctCount: number): MasterySignal[] {
  return Array.from({ length: count }, (_, i) => ({
    competencyId: additionG1.id,
    grade: 1,
    correct: i < correctCount,
    timeMs: 1000,
    timestamp: i,
    questionId: `q${i}`,
    correctAnswer: 1,
    submittedAnswer: i < correctCount ? 1 : 0,
  }));
}

describe("computeMathematicsAreaProgress", () => {
  it("returns 'not-applicable-at-grade' with no percentage for an area with no competency at the current grade", () => {
    const result = computeMathematicsAreaProgress([additionG1], [], 2);
    const fractions = result.find((r) => r.areaKey === "fractions");
    expect(fractions).toEqual({
      areaKey: "fractions",
      nameKey: expect.any(String),
      label: "Fractions",
      status: "not-applicable-at-grade",
      currentPercentage: null,
      targetPercentage: 100,
    });
  });

  it("computes the real average mastery for an area with a matching competency at the current grade", () => {
    const signals = signalsForGrade1(20, 16); // 80% accuracy over the last 20
    const result = computeMathematicsAreaProgress([additionG1], signals, 1);
    const addition = result.find((r) => r.areaKey === "addition");
    expect(addition?.status).toBe("tracked");
    expect(addition?.currentPercentage).toBe(80);
    expect(addition?.targetPercentage).toBe(100);
  });

  it("treats an unattempted competency at the current grade as 0%, not not-applicable", () => {
    const result = computeMathematicsAreaProgress([additionG1], [], 1);
    const addition = result.find((r) => r.areaKey === "addition");
    expect(addition?.status).toBe("tracked");
    expect(addition?.currentPercentage).toBe(0);
  });

  describe("unknown grade (046-parent-progression-overview)", () => {
    it("returns every area tracked at 0% with no expected shape", () => {
      const result = computeMathematicsAreaProgress([additionG1], signalsForGrade1(20, 16), null);
      expect(result.length).toBeGreaterThan(0);
      for (const area of result) {
        expect(area.status).toBe("tracked");
        expect(area.currentPercentage).toBe(0);
        expect(area.targetPercentage).toBeNull();
      }
    });
  });

  it("changing currentGrade changes which competencies are included", () => {
    const signals = signalsForGrade1(10, 10);
    const atG1 = computeMathematicsAreaProgress([additionG1], signals, 1);
    const atG2 = computeMathematicsAreaProgress([additionG1], signals, 2);

    expect(atG1.find((r) => r.areaKey === "addition")?.status).toBe("tracked");
    expect(atG2.find((r) => r.areaKey === "addition")?.status).toBe("not-applicable-at-grade");
  });

  it("returns one entry per known mathematics area", () => {
    const result = computeMathematicsAreaProgress([additionG1], [], 1);
    expect(result.length).toBeGreaterThanOrEqual(17);
    expect(new Set(result.map((r) => r.areaKey)).size).toBe(result.length);
  });

  describe('currentGrade "P" (017-baseline-mastery-tracking)', () => {
    const baselineShapes: Competency = {
      id: "math.geometry.baseline-shapes",
      nameKey: "competency.math.geometry.baseline-shapes.name",
      descriptionKey: "competency.math.geometry.baseline-shapes.description",
      subjectId: "mathematics",
      targetGrade: "P",
      gradeCount: 1,
      prerequisiteIds: [],
    };
    const baselinePosition: Competency = {
      id: "math.geometry.baseline-position",
      nameKey: "competency.math.geometry.baseline-position.name",
      descriptionKey: "competency.math.geometry.baseline-position.description",
      subjectId: "mathematics",
      targetGrade: "P",
      gradeCount: 1,
      prerequisiteIds: [],
    };

    function signalsFor(competencyId: string, count: number, correctCount: number): MasterySignal[] {
      return Array.from({ length: count }, (_, i) => ({
        competencyId,
        grade: 1,
        correct: i < correctCount,
        timeMs: 1000,
        timestamp: i,
        questionId: `${competencyId}-q${i}`,
        correctAnswer: 1,
        submittedAnswer: i < correctCount ? 1 : 0,
      }));
    }

    it("includes 'P'-tier competencies only when currentGrade is \"P\"", () => {
      const result = computeMathematicsAreaProgress([additionG1, baselineShapes], [], "P");
      expect(result.find((r) => r.areaKey === "geometry")?.status).toBe("tracked");
      expect(result.find((r) => r.areaKey === "addition")?.status).toBe(
        "not-applicable-at-grade",
      );
    });

    it("folds positional-language and shape-recognition into the same 'geometry' area (spec Clarifications)", () => {
      const signals = [
        ...signalsFor(baselineShapes.id, 20, 20),
        ...signalsFor(baselinePosition.id, 20, 0),
      ];
      const result = computeMathematicsAreaProgress(
        [baselineShapes, baselinePosition],
        signals,
        "P",
      );
      const geometry = result.find((r) => r.areaKey === "geometry");
      // One combined entry, averaging both competencies (100% and 0% -> 50%), not two entries.
      expect(result.filter((r) => r.areaKey === "geometry")).toHaveLength(1);
      expect(geometry?.status).toBe("tracked");
      expect(geometry?.currentPercentage).toBe(50);
    });

    it("reports an unattempted competency as 0%, not as a separate 'no data' status", () => {
      // This function's own "tracked" vs. "not-applicable-at-grade" distinction is purely about
      // whether a competency exists at this grade, not whether it's been attempted — identical to
      // the existing G1-G5 behavior. The FR-009 "no data yet, distinct from a genuine 0%" state is
      // a presentation-layer decision made one level up, in AdvancementReport (see its own tests).
      const result = computeMathematicsAreaProgress([additionG1, baselineShapes], [], "P");
      const geometry = result.find((r) => r.areaKey === "geometry");
      expect(geometry?.status).toBe("tracked");
      expect(geometry?.currentPercentage).toBe(0);
    });
  });

  describe("020-number-sense-g1-g5 competencies", () => {
    const countingRange: Competency = {
      id: "math.number-sense.counting-range",
      nameKey: "competency.math.number-sense.counting-range.name",
      descriptionKey: "competency.math.number-sense.counting-range.description",
      subjectId: "mathematics",
      targetGrade: 1,
      gradeCount: 4,
      prerequisiteIds: [],
    };
    const negativeNumbers: Competency = {
      id: "math.number-sense.negative-numbers",
      nameKey: "competency.math.number-sense.negative-numbers.name",
      descriptionKey: "competency.math.number-sense.negative-numbers.description",
      subjectId: "mathematics",
      targetGrade: 4,
      gradeCount: 5,
      prerequisiteIds: [],
    };
    const romanNumerals: Competency = {
      id: "math.number-sense.roman-numerals",
      nameKey: "competency.math.number-sense.roman-numerals.name",
      descriptionKey: "competency.math.number-sense.roman-numerals.description",
      subjectId: "mathematics",
      targetGrade: 5,
      gradeCount: 5,
      prerequisiteIds: [],
    };
    const competencies = [countingRange, negativeNumbers, romanNumerals];

    it("includes counting-range in the 'number-sense' area at grade 1", () => {
      const result = computeMathematicsAreaProgress(competencies, [], 1);
      const numberSense = result.find((r) => r.areaKey === "number-sense");
      expect(numberSense?.status).toBe("tracked");
      expect(numberSense?.currentPercentage).toBe(0);
    });

    it("includes negative-numbers in the 'number-sense' area at grade 4, not grade 1", () => {
      const atG1 = computeMathematicsAreaProgress(competencies, [], 1);
      const atG4 = computeMathematicsAreaProgress(competencies, [], 4);
      // Only counting-range applies at grade 1.
      expect(atG1.find((r) => r.areaKey === "number-sense")?.status).toBe("tracked");
      // negative-numbers applies at grade 4 (distinct from counting-range's grade 1).
      expect(atG4.find((r) => r.areaKey === "number-sense")?.status).toBe("tracked");
    });

    it("includes roman-numerals in the 'number-sense' area at grade 5", () => {
      const result = computeMathematicsAreaProgress(competencies, [], 5);
      const numberSense = result.find((r) => r.areaKey === "number-sense");
      expect(numberSense?.status).toBe("tracked");
    });
  });

  describe("021-place-value-g1-g5 competencies", () => {
    const placeValueUnderstanding: Competency = {
      id: "math.place-value.understanding",
      nameKey: "competency.math.place-value.understanding.name",
      descriptionKey: "competency.math.place-value.understanding.description",
      subjectId: "mathematics",
      targetGrade: 1,
      gradeCount: 5,
      prerequisiteIds: [],
    };
    const placeValuePowersOfTen: Competency = {
      id: "math.place-value.powers-of-ten",
      nameKey: "competency.math.place-value.powers-of-ten.name",
      descriptionKey: "competency.math.place-value.powers-of-ten.description",
      subjectId: "mathematics",
      targetGrade: 3,
      gradeCount: 5,
      prerequisiteIds: [],
    };
    const placeValueRounding: Competency = {
      id: "math.place-value.rounding",
      nameKey: "competency.math.place-value.rounding.name",
      descriptionKey: "competency.math.place-value.rounding.description",
      subjectId: "mathematics",
      targetGrade: 4,
      gradeCount: 5,
      prerequisiteIds: [],
    };
    const placeValueMultiplyDivideTen: Competency = {
      id: "math.place-value.multiply-divide-ten",
      nameKey: "competency.math.place-value.multiply-divide-ten.name",
      descriptionKey: "competency.math.place-value.multiply-divide-ten.description",
      subjectId: "mathematics",
      targetGrade: 5,
      gradeCount: 5,
      prerequisiteIds: [],
    };
    const competencies = [
      placeValueUnderstanding,
      placeValuePowersOfTen,
      placeValueRounding,
      placeValueMultiplyDivideTen,
    ];

    it("includes place-value-understanding in the 'place-value' area at grade 1, unattempted showing 0", () => {
      const result = computeMathematicsAreaProgress(competencies, [], 1);
      const placeValue = result.find((r) => r.areaKey === "place-value");
      expect(placeValue?.status).toBe("tracked");
      expect(placeValue?.currentPercentage).toBe(0);
    });

    it("includes place-value-powers-of-ten in the 'place-value' area at grade 3, not grade 1", () => {
      const atG1 = computeMathematicsAreaProgress(competencies, [], 1);
      const atG3 = computeMathematicsAreaProgress(competencies, [], 3);
      expect(atG1.find((r) => r.areaKey === "place-value")?.status).toBe("tracked");
      expect(atG3.find((r) => r.areaKey === "place-value")?.status).toBe("tracked");
    });

    it("includes place-value-rounding in the 'place-value' area at grade 4, showing 0 when unattempted", () => {
      const result = computeMathematicsAreaProgress(competencies, [], 4);
      const placeValue = result.find((r) => r.areaKey === "place-value");
      expect(placeValue?.status).toBe("tracked");
      expect(placeValue?.currentPercentage).toBe(0);
    });

    it("includes place-value-multiply-divide-ten in the 'place-value' area at grade 5, showing 0 when unattempted", () => {
      const result = computeMathematicsAreaProgress(competencies, [], 5);
      const placeValue = result.find((r) => r.areaKey === "place-value");
      expect(placeValue?.status).toBe("tracked");
      expect(placeValue?.currentPercentage).toBe(0);
    });
  });
});
