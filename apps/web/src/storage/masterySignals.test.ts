import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { beforeEach, describe, expect, it } from "vitest";

import { readMasterySignals } from "./masterySignals.js";
import { addSignal, clear } from "./progressCache.js";

function makeSignal(overrides: Partial<MasterySignal> = {}): MasterySignal {
  return {
    competencyId: "math.addition.mental",
    grade: 1,
    correct: true,
    timeMs: 1000,
    timestamp: 1,
    questionId: "q1",
    correctAnswer: 2,
    submittedAnswer: 2,
    ...overrides,
  };
}

beforeEach(() => {
  clear("alex");
  clear("sam");
});

describe("readMasterySignals", () => {
  it("returns [] for a child with no history", () => {
    expect(readMasterySignals("alex")).toEqual([]);
  });

  it("reads back what was added, per child", () => {
    addSignal("alex", makeSignal({ questionId: "alex-q1" }));
    addSignal("sam", makeSignal({ questionId: "sam-q1" }));
    expect(readMasterySignals("alex").map((s) => s.questionId)).toEqual(["alex-q1"]);
    expect(readMasterySignals("sam").map((s) => s.questionId)).toEqual(["sam-q1"]);
  });

  it("never touches localStorage", () => {
    addSignal("alex", makeSignal());
    expect(window.localStorage.length).toBe(0);
  });
});
