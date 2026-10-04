import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import { computeActivityScore } from "../src/activity-score.js";
import { makeSignals } from "./helpers.js";

const competency: Competency = {
  id: "c",
  nameKey: "competency.c.name",
  descriptionKey: "competency.c.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 1,
  prerequisiteIds: [],
  scoreInputs: [{ kind: "activity", id: "c" }],
};

function tagged(activityKey: string | undefined, count: number, correct: number, startTimestamp = 0): MasterySignal[] {
  return makeSignals({ competencyId: "c", grade: 1, count, correct, startTimestamp }).map((s) =>
    activityKey === undefined ? s : { ...s, activityKey },
  );
}

describe("computeActivityScore (054-per-activity-scores)", () => {
  it("counts only signals tagged with the activity", () => {
    const signals = [...tagged("a", 20, 20), ...tagged("b", 20, 0, 100)];
    const a = computeActivityScore(signals, competency, "a", { isDefaultActivity: false });
    expect(a).toMatchObject({ activityKey: "a", correct: 20, total: 20, percentage: 100, status: "passed" });
  });

  it("isolates sibling activities", () => {
    const signals = [...tagged("a", 20, 20), ...tagged("b", 20, 8, 100)];
    const b = computeActivityScore(signals, competency, "b", { isDefaultActivity: false });
    expect(b).toMatchObject({ correct: 8, total: 20, percentage: 40, status: "not-yet" });
  });

  it("attributes untagged signals only to the default activity", () => {
    const signals = tagged(undefined, 20, 20);
    expect(computeActivityScore(signals, competency, "a", { isDefaultActivity: true })?.percentage).toBe(100);
    expect(computeActivityScore(signals, competency, "b", { isDefaultActivity: false })).toBeUndefined();
  });

  it("returns undefined below the attempt threshold", () => {
    expect(computeActivityScore(tagged("a", 5, 5), competency, "a", { isDefaultActivity: false })).toBeUndefined();
  });
});
