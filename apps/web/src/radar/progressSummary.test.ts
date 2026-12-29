import { describe, expect, it } from "vitest";

import type { MathematicsAreaProgress } from "./mathematicsRadar.js";
import {
  STRENGTH_THRESHOLD,
  WORK_ON_THRESHOLD,
  deriveProgressSummary,
} from "./progressSummary.js";

function area(
  areaKey: string,
  currentPercentage: number | null,
  status: MathematicsAreaProgress["status"] = "tracked",
): MathematicsAreaProgress {
  return {
    areaKey,
    nameKey: `area.${areaKey}`,
    label: areaKey,
    status,
    currentPercentage,
    targetPercentage: 100,
  };
}

describe("deriveProgressSummary", () => {
  it("reports no data and empty lists when nothing is practised", () => {
    const summary = deriveProgressSummary([area("a", 0), area("b", 0)], 2);
    expect(summary).toMatchObject({
      hasData: false,
      overallPercentage: null,
      strengths: [],
      workOn: [],
      grade: 2,
      subjectKey: "mathematics",
    });
  });

  it("reports no data for an empty area list", () => {
    expect(deriveProgressSummary([], null).hasData).toBe(false);
  });

  it("splits strengths and work-on for a mixed-result child", () => {
    const summary = deriveProgressSummary(
      [area("a", 90), area("b", 30), area("c", 65), area("d", 0)],
      3,
    );
    expect(summary.hasData).toBe(true);
    expect(summary.strengths.map((s) => s.areaKey)).toEqual(["a"]);
    expect(summary.workOn.map((s) => s.areaKey)).toEqual(["b"]);
    expect(summary.overallPercentage).toBeCloseTo(46.25);
  });

  it("applies the thresholds inclusively for strengths and exclusively for work-on", () => {
    const summary = deriveProgressSummary(
      [area("s", STRENGTH_THRESHOLD), area("w", WORK_ON_THRESHOLD), area("w2", WORK_ON_THRESHOLD - 1)],
      1,
    );
    expect(summary.strengths.map((s) => s.areaKey)).toEqual(["s"]);
    expect(summary.workOn.map((s) => s.areaKey)).toEqual(["w2"]);
  });

  it("ignores areas not applicable at the grade", () => {
    const summary = deriveProgressSummary([area("a", 100), area("n", null, "not-applicable-at-grade")], 1);
    expect(summary.overallPercentage).toBe(100);
    expect(summary.strengths).toHaveLength(1);
    expect(summary.workOn).toEqual([]);
  });
});
