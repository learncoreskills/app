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
    const signals = signalsForGrade1(10, 8); // 80% accuracy over the last 10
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
        ...signalsFor(baselineShapes.id, 10, 10),
        ...signalsFor(baselinePosition.id, 10, 0),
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
});
