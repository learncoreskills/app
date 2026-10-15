import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../domain/curriculum/aliasMap.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../domain/curriculum/aliasMap.js")>();
  const map = { "math.addition.mental": ["math.skill.g1-op-1"] };
  return { ...actual, loadedAliasMap: () => map };
});

import { readMasterySignals } from "./masterySignals.js";
import { addSignal, clear, getSignals } from "./progressCache.js";

function makeSignal(competencyId: string, questionId: string): MasterySignal {
  return { competencyId, grade: 1, correct: true, timeMs: 1, timestamp: 1, questionId, correctAnswer: 2, submittedAnswer: 2 };
}

beforeEach(() => clear("alex"));

describe("readMasterySignals with the alias map (057 T033)", () => {
  it("also credits the mapped skill at read time", () => {
    addSignal("alex", makeSignal("math.addition.mental", "q1"));
    expect(readMasterySignals("alex").map((s) => s.competencyId)).toEqual([
      "math.addition.mental",
      "math.skill.g1-op-1",
    ]);
  });

  it("leaves stored bytes unchanged after a read", () => {
    addSignal("alex", makeSignal("math.addition.mental", "q1"));
    const before = JSON.stringify(getSignals("alex"));
    readMasterySignals("alex");
    readMasterySignals("alex");
    expect(JSON.stringify(getSignals("alex"))).toBe(before);
    expect(window.localStorage.length).toBe(0);
  });

  it("returns the same array for the same snapshot", () => {
    addSignal("alex", makeSignal("math.addition.mental", "q1"));
    expect(readMasterySignals("alex")).toBe(readMasterySignals("alex"));
  });
});
