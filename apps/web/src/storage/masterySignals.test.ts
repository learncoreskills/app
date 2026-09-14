import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { beforeEach, describe, expect, it } from "vitest";

import { appendMasterySignal, readMasterySignals, writeMasterySignals } from "./masterySignals.js";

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

describe("writeMasterySignals", () => {
  it("fully replaces a prior log rather than merging with it", () => {
    appendMasterySignal("alex", makeSignal({ questionId: "old" }));

    const replacement = [makeSignal({ questionId: "new-1" }), makeSignal({ questionId: "new-2" })];
    writeMasterySignals("alex", replacement);

    expect(readMasterySignals("alex")).toEqual(replacement);
  });

  it("can write an empty log", () => {
    appendMasterySignal("alex", makeSignal());
    writeMasterySignals("alex", []);
    expect(readMasterySignals("alex")).toEqual([]);
  });

  it("does not affect another child's signals", () => {
    appendMasterySignal("sam", makeSignal({ questionId: "sam-q1" }));
    writeMasterySignals("alex", [makeSignal({ questionId: "alex-q1" })]);

    expect(readMasterySignals("sam")).toHaveLength(1);
    expect(readMasterySignals("sam")[0]?.questionId).toBe("sam-q1");
  });
});
