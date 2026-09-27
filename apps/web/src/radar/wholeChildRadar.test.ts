import { describe, expect, it } from "vitest";

import type { MathematicsAreaProgress } from "./mathematicsRadar.js";
import { computeWholeChildSkillMap } from "./wholeChildRadar.js";

function trackedArea(percentage: number): MathematicsAreaProgress {
  return {
    areaKey: "addition",
    nameKey: "curriculum.area.addition",
    label: "Addition",
    status: "tracked",
    currentPercentage: percentage,
    targetPercentage: 100,
  };
}

function notApplicableArea(): MathematicsAreaProgress {
  return {
    areaKey: "fractions",
    nameKey: "curriculum.area.fractions",
    label: "Fractions",
    status: "not-applicable-at-grade",
    currentPercentage: null,
    targetPercentage: 100,
  };
}

describe("computeWholeChildSkillMap", () => {
  it("returns one entry per skills-framework domain", () => {
    const result = computeWholeChildSkillMap([trackedArea(80)]);
    expect(result.length).toBeGreaterThanOrEqual(20);
    expect(new Set(result.map((r) => r.domainKey)).size).toBe(result.length);
  });

  it("the mathematics domain is tracked with the average of tracked mathematics areas", () => {
    const result = computeWholeChildSkillMap([trackedArea(80), trackedArea(60), notApplicableArea()]);
    const mathematics = result.find((r) => r.domainKey === "mathematics");
    expect(mathematics?.status).toBe("tracked");
    expect(mathematics?.currentPercentage).toBe(70);
    expect(mathematics?.targetPercentage).toBe(100);
  });

  it("every non-mathematics domain is not-tracked-yet with no percentage", () => {
    const result = computeWholeChildSkillMap([trackedArea(80)]);
    const others = result.filter((r) => r.domainKey !== "mathematics");
    expect(others.length).toBeGreaterThan(0);
    for (const domain of others) {
      expect(domain.status).toBe("not-tracked-yet");
      expect(domain.currentPercentage).toBeNull();
      expect(domain.targetPercentage).toBeNull();
    }
  });

  it("drops the mathematics target when the grade is unknown (046)", () => {
    const noGrade: MathematicsAreaProgress = { ...trackedArea(0), targetPercentage: null };
    const mathematics = computeWholeChildSkillMap([noGrade]).find((r) => r.domainKey === "mathematics");
    expect(mathematics?.status).toBe("tracked");
    expect(mathematics?.currentPercentage).toBe(0);
    expect(mathematics?.targetPercentage).toBeNull();
  });

  it("returns 0 (not NaN) for the mathematics domain when zero areas are tracked", () => {
    const result = computeWholeChildSkillMap([notApplicableArea()]);
    const mathematics = result.find((r) => r.domainKey === "mathematics");
    expect(mathematics?.status).toBe("tracked");
    expect(mathematics?.currentPercentage).toBe(0);
    expect(Number.isNaN(mathematics?.currentPercentage)).toBe(false);
  });
});
