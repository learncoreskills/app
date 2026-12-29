import type { Competency } from "@learncoreskills/competency-model";
import { describe, expect, it } from "vitest";

import { computeCompetencyGradeScore } from "../src/competency-score.js";
import { makeSignals } from "./helpers.js";

function competency(overrides: Partial<Competency> = {}): Competency {
  return {
    id: "c",
    nameKey: "competency.c.name",
    descriptionKey: "competency.c.description",
    subjectId: "mathematics",
    targetGrade: 1,
    gradeCount: 5,
    prerequisiteIds: [],
    ...overrides,
  };
}

describe("computeCompetencyGradeScore", () => {
  it("returns not-evaluable when scoreInputs is empty/undefined, never throws", () => {
    const withoutField = competency();
    const withEmptyArray = competency({ scoreInputs: [] });

    expect(computeCompetencyGradeScore([], withoutField, 1, [withoutField])).toEqual({
      status: "not-evaluable",
    });
    expect(computeCompetencyGradeScore([], withEmptyArray, 1, [withEmptyArray])).toEqual({
      status: "not-evaluable",
    });
  });

  it("averages two activity inputs at equal weight (default, no weight set)", () => {
    // 20 attempts is the fast-pass floor (FAST_PASS_ATTEMPTS) for computeGradeMastery's percentage.
    const signals = [
      ...makeSignals({ competencyId: "act-a", grade: 1, count: 20, correct: 20 }), // 100%
      ...makeSignals({ competencyId: "act-b", grade: 1, count: 20, correct: 10, startTimestamp: 1000 }), // 50%
    ];
    const main = competency({
      id: "main",
      scoreInputs: [
        { kind: "activity", id: "act-a" },
        { kind: "activity", id: "act-b" },
      ],
    });

    const result = computeCompetencyGradeScore(signals, main, 1, [main]);
    expect(result).toEqual({ status: "evaluable", score: 75, attemptsConsidered: 40 });
  });

  it("weights one activity + one prerequisite-competency input with explicit unequal weights", () => {
    const prereq = competency({
      id: "prereq",
      scoreInputs: [{ kind: "activity", id: "prereq-act" }],
    });
    const signals = [
      ...makeSignals({ competencyId: "main-act", grade: 1, count: 20, correct: 20 }), // 100%
      ...makeSignals({ competencyId: "prereq-act", grade: 1, count: 20, correct: 10, startTimestamp: 1000 }), // 50%
    ];
    const main = competency({
      id: "main",
      scoreInputs: [
        { kind: "activity", id: "main-act", weight: 3 },
        { kind: "competency", id: "prereq", weight: 1 },
      ],
    });

    const result = computeCompetencyGradeScore(signals, main, 1, [main, prereq]);
    // prereq's own score = 50 (single activity input). Σ(score×weight)/Σ(weight) = (100*3+50*1)/4 = 87.5
    expect(result.status).toBe("evaluable");
    if (result.status === "evaluable") {
      expect(result.score).toBeCloseTo(87.5);
    }
  });

  it("resolves a two-level-deep prerequisite chain recursively and terminates", () => {
    const grandparent = competency({
      id: "grandparent",
      scoreInputs: [{ kind: "activity", id: "grandparent-act" }],
    });
    const parent = competency({
      id: "parent",
      scoreInputs: [{ kind: "competency", id: "grandparent" }],
    });
    const child = competency({
      id: "child",
      scoreInputs: [{ kind: "competency", id: "parent" }],
    });
    const signals = makeSignals({ competencyId: "grandparent-act", grade: 1, count: 20, correct: 16 }); // 80%

    const result = computeCompetencyGradeScore(signals, child, 1, [grandparent, parent, child]);
    expect(result).toEqual({ status: "evaluable", score: 80, attemptsConsidered: 20 });
  });

  it("contributes 0 to the weighted sum when an activity input has fewer than FAST_PASS_ATTEMPTS signals (not-started)", () => {
    const main = competency({
      id: "main",
      scoreInputs: [{ kind: "activity", id: "never-attempted-act" }],
    });
    const result = computeCompetencyGradeScore([], main, 1, [main]);
    expect(result).toEqual({ status: "evaluable", score: 0, attemptsConsidered: 0 });
  });

  it("contributes 0 to the weighted sum when a kind:'competency' input references an id that doesn't resolve", () => {
    const main = competency({
      id: "main",
      scoreInputs: [{ kind: "competency", id: "does-not-exist" }],
    });
    const result = computeCompetencyGradeScore([], main, 1, [main]);
    expect(result).toEqual({ status: "evaluable", score: 0, attemptsConsidered: 0 });
  });

  it("contributes 0 to the weighted sum when a kind:'competency' input is itself not-evaluable", () => {
    const notEvaluablePrereq = competency({ id: "empty-prereq" });
    const signals = makeSignals({ competencyId: "main-act", grade: 1, count: 20, correct: 20 }); // 100%
    const main = competency({
      id: "main",
      scoreInputs: [
        { kind: "activity", id: "main-act" },
        { kind: "competency", id: "empty-prereq" },
      ],
    });

    const result = computeCompetencyGradeScore(signals, main, 1, [main, notEvaluablePrereq]);
    // equal weight: (100*1 + 0*1) / 2 = 50 — never propagates "not-evaluable" upward.
    expect(result).toEqual({ status: "evaluable", score: 50, attemptsConsidered: 20 });
  });
});
