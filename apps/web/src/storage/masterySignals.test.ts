import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { beforeEach, describe, expect, it } from "vitest";

import { appendMasterySignal, readMasterySignals } from "./masterySignals.js";

function makeSignal(overrides: Partial<MasterySignal> = {}): MasterySignal {
  return {
    competencyId: "math.addition.mental",
    tier: 1,
    correct: true,
    timeMs: 1000,
    timestamp: Date.now(),
    questionId: "q1",
    ...overrides,
  };
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("readMasterySignals", () => {
  it("returns [] when nothing is stored yet", () => {
    expect(readMasterySignals("alex")).toEqual([]);
  });
});

describe("appendMasterySignal", () => {
  it("makes the signal readable back via readMasterySignals", () => {
    const signal = makeSignal();
    appendMasterySignal("alex", signal);
    expect(readMasterySignals("alex")).toEqual([signal]);
  });

  it("accumulates multiple signals in order", () => {
    const first = makeSignal({ questionId: "q1" });
    const second = makeSignal({ questionId: "q2" });
    appendMasterySignal("alex", first);
    appendMasterySignal("alex", second);
    expect(readMasterySignals("alex")).toEqual([first, second]);
  });

  it("keeps different children's signals fully separate", () => {
    appendMasterySignal("alex", makeSignal({ questionId: "alex-q1" }));
    appendMasterySignal("sam", makeSignal({ questionId: "sam-q1" }));

    expect(readMasterySignals("alex")).toHaveLength(1);
    expect(readMasterySignals("alex")[0]?.questionId).toBe("alex-q1");
    expect(readMasterySignals("sam")).toHaveLength(1);
    expect(readMasterySignals("sam")[0]?.questionId).toBe("sam-q1");
  });
});
