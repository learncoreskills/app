import { restoreProgress } from "@learncoreskills/progress-store";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { addSignal, clear, entryToSignal, getSignals, getVersion, hydrateProgress, isHydrated, subscribe } from "./progressCache.js";

const base = {
  id: "c:s:1:q",
  childId: "c",
  subjectId: "s",
  competencyId: "addition",
  grade: 2,
  questionId: "q",
  correctAnswer: 4,
  submittedAnswer: 5,
  correct: false,
  timestamp: 1,
};

describe("entryToSignal", () => {
  it("maps fields, using timeTakenMs and keeping activityKey", () => {
    expect(entryToSignal({ ...base, timeTakenMs: 900, activityKey: "act" })).toEqual({
      competencyId: "addition",
      grade: 2,
      correct: false,
      timeMs: 900,
      timestamp: 1,
      questionId: "q",
      correctAnswer: 4,
      submittedAnswer: 5,
      activityKey: "act",
    });
  });

  it("defaults timeMs to 0 and omits activityKey when absent", () => {
    const signal = entryToSignal(base);
    expect(signal.timeMs).toBe(0);
    expect("activityKey" in signal).toBe(false);
  });
});

describe("progress cache", () => {
  beforeEach(() => {
    clear("c");
    clear("d");
  });

  it("is empty and unhydrated by default", () => {
    expect(getSignals("c")).toEqual([]);
    expect(isHydrated("c")).toBe(false);
  });

  it("hydrates from IndexedDB, replacing the snapshot, and notifies subscribers", async () => {
    await restoreProgress("c", [{ ...base, timeTakenMs: 5 }], []);
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);
    await hydrateProgress("c");
    expect(getSignals("c")).toHaveLength(1);
    expect(getSignals("c")[0]?.timeMs).toBe(5);
    expect(isHydrated("c")).toBe(true);
    expect(listener).toHaveBeenCalled();
    unsubscribe();
  });

  it("addSignal keeps the 50 most recent per (competency, grade, activity) only", () => {
    const sig = (i: number, activityKey?: string) => ({ ...entryToSignal(base), timestamp: i, questionId: `q${i}`, ...(activityKey ? { activityKey } : {}) });
    addSignal("c", sig(0, "other"));
    for (let i = 1; i <= 60; i += 1) addSignal("c", sig(i));
    const kept = getSignals("c");
    expect(kept.filter((s) => s.activityKey === undefined)).toHaveLength(50);
    expect(kept.filter((s) => s.activityKey === "other")).toHaveLength(1);
    expect(kept.some((s) => s.questionId === "q1")).toBe(false);
    expect(kept.some((s) => s.questionId === "q60")).toBe(true);
  });

  it("clear forgets one child and bumps the version", () => {
    addSignal("c", entryToSignal(base));
    const before = getVersion();
    clear("c");
    expect(getSignals("c")).toEqual([]);
    expect(isHydrated("c")).toBe(false);
    expect(getVersion()).toBeGreaterThan(before);
  });
});
