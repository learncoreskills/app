import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import { creditSignalsThroughAliasMap, resolveCompetencyIds, type AliasMap } from "./aliasMap.js";

const MAP: AliasMap = {
  "math.addition.mental": ["math.skill.g1-op-1", "math.skill.g1-op-2"],
  "math.addition.other": ["math.skill.g1-op-1"],
};

function signal(competencyId: string, questionId: string, over: Partial<MasterySignal> = {}): MasterySignal {
  return {
    competencyId,
    grade: 1,
    correct: true,
    timeMs: 10,
    timestamp: 100,
    questionId,
    correctAnswer: 1,
    submittedAnswer: 1,
    ...over,
  };
}

describe("creditSignalsThroughAliasMap (057 T033)", () => {
  it("credits an old-id row to each mapped skill and passes new-id rows through", () => {
    const input = [signal("math.addition.mental", "q1"), signal("math.skill.g3-op-1", "q2")];
    const out = creditSignalsThroughAliasMap(input, MAP);
    expect(out.slice(0, 2)).toEqual(input);
    expect(out.slice(2).map((s) => s.competencyId)).toEqual(["math.skill.g1-op-1", "math.skill.g1-op-2"]);
  });

  it("is deterministic: identical inputs give identical output", () => {
    const input = [signal("math.addition.mental", "q1"), signal("math.addition.other", "q2", { timestamp: 200 })];
    expect(creditSignalsThroughAliasMap(input, MAP)).toEqual(creditSignalsThroughAliasMap([...input], MAP));
  });

  it("does not double-count an answer stored under both an old id and a new id", () => {
    const input = [signal("math.addition.mental", "q1"), signal("math.skill.g1-op-1", "q1")];
    const out = creditSignalsThroughAliasMap(input, MAP);
    expect(out.filter((s) => s.competencyId === "math.skill.g1-op-1")).toHaveLength(1);
    expect(out.filter((s) => s.competencyId === "math.skill.g1-op-2")).toHaveLength(1);
  });

  it("counts one answer once per skill even when two old ids map to the same skill", () => {
    const input = [signal("math.addition.mental", "q1"), signal("math.addition.other", "q1")];
    const out = creditSignalsThroughAliasMap(input, MAP);
    expect(out.filter((s) => s.competencyId === "math.skill.g1-op-1")).toHaveLength(1);
  });

  it("keeps an unmapped id as-is and never mutates the input", () => {
    const input = [signal("math.legacy.unknown", "q1")];
    const frozen = JSON.stringify(input);
    expect(creditSignalsThroughAliasMap(input, MAP)).toEqual(input);
    expect(JSON.stringify(input)).toBe(frozen);
  });

  it("resolveCompetencyIds is [] for new and unknown ids", () => {
    expect(resolveCompetencyIds(MAP, "math.skill.g1-op-1")).toEqual([]);
    expect(resolveCompetencyIds(MAP, "toString")).toEqual([]);
  });
});
