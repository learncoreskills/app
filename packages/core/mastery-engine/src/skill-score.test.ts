import { describe, expect, it } from "vitest";

import type { ActivityScore } from "./activity-score.js";
import { computeSkillScore } from "./skill-score.js";

const act = (percentage: number): ActivityScore => ({
  activityKey: "a",
  correct: percentage,
  total: 100,
  percentage,
  status: percentage >= 80 ? "passed" : "not-yet",
});

describe("computeSkillScore", () => {
  it("weights 100% and 40% at 1:2 to 60%", () => {
    expect(computeSkillScore([{ score: act(100), weight: 1 }, { score: act(40), weight: 2 }])?.percentage).toBeCloseTo(60);
  });
  it("weights 0% and 100% at 1:2 to ~67%", () => {
    expect(computeSkillScore([{ score: act(0), weight: 1 }, { score: act(100), weight: 2 }])?.percentage).toBeCloseTo(66.67, 1);
  });
  it("a single activity is itself", () => {
    expect(computeSkillScore([{ score: act(85), weight: 3 }])).toEqual({ percentage: 85, status: "passed" });
  });
  it("counts an unplayed activity as 0%", () => {
    const s = computeSkillScore([{ score: act(100), weight: 1 }, { score: undefined, weight: 1 }]);
    expect(s).toEqual({ percentage: 50, status: "not-yet" });
  });
  it("treats an invalid weight as 1", () => {
    for (const weight of [0, -2, NaN, Infinity]) {
      expect(computeSkillScore([{ score: act(100), weight }, { score: act(0), weight: 1 }])?.percentage).toBeCloseTo(50);
    }
  });
  it("is undefined when empty or all unplayed", () => {
    expect(computeSkillScore([])).toBeUndefined();
    expect(computeSkillScore([{ score: undefined, weight: 1 }])).toBeUndefined();
  });
  it("passes at exactly the threshold", () => {
    expect(computeSkillScore([{ score: act(80), weight: 1 }])?.status).toBe("passed");
  });
});
