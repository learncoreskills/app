import type { Competency } from "@learncoreskills/competency-model";
import { describe, expect, it } from "vitest";

import { isValidTier } from "../src/tier.js";

const competency: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  level: 1,
  tierCount: 5,
  prerequisiteIds: [],
};

describe("isValidTier", () => {
  it("returns true for a tier within range", () => {
    expect(isValidTier(competency, 3)).toBe(true);
  });

  it("returns true for the lower bound", () => {
    expect(isValidTier(competency, 1)).toBe(true);
  });

  it("returns true for the upper bound", () => {
    expect(isValidTier(competency, 5)).toBe(true);
  });

  it("returns false for a tier above tierCount", () => {
    expect(isValidTier(competency, 6)).toBe(false);
  });

  it("returns false for a tier below 1", () => {
    expect(isValidTier(competency, 0)).toBe(false);
  });

  it("returns false for a non-integer tier", () => {
    expect(isValidTier(competency, 1.5)).toBe(false);
  });
});
