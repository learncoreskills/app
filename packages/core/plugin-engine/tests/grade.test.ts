import type { Competency } from "@learncoreskills/competency-model";
import { describe, expect, it } from "vitest";

import { isValidGrade } from "../src/grade.js";

const competency: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: [],
};

describe("isValidGrade", () => {
  it("returns true for a grade within range", () => {
    expect(isValidGrade(competency, 3)).toBe(true);
  });

  it("returns true for the lower bound", () => {
    expect(isValidGrade(competency, 1)).toBe(true);
  });

  it("returns true for the upper bound", () => {
    expect(isValidGrade(competency, 5)).toBe(true);
  });

  it("returns false for a grade above gradeCount", () => {
    expect(isValidGrade(competency, 6)).toBe(false);
  });

  it("returns false for a grade below 1", () => {
    expect(isValidGrade(competency, 0)).toBe(false);
  });

  it("returns false for a non-integer grade", () => {
    expect(isValidGrade(competency, 1.5)).toBe(false);
  });
});
