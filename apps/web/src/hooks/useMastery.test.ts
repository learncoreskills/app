import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { appendMasterySignal } from "../storage/masterySignals.js";
import { useMastery } from "./useMastery.js";

function makeSignal(overrides: Partial<MasterySignal> = {}): MasterySignal {
  return {
    competencyId: "math.addition.mental",
    grade: 1,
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

describe("useMastery", () => {
  it("returns null when childId is null", () => {
    const { result } = renderHook(() => useMastery(null));
    expect(result.current).toBeNull();
  });

  it("returns 0% for every known competency when no signals have been recorded", () => {
    const { result } = renderHook(() => useMastery("alex"));
    // One entry per competency in curriculum.ts's allCompetencies: 4 math.*.mental competencies
    // (addition, subtraction, multiplication, division — 014-mental-subtraction-multiplication-
    // division-exercise) + 10 baseline "P" competencies (017-baseline-mastery-tracking) + 8
    // number-sense Grade 1-5 competencies (020-number-sense-g1-g5) + 4 place-value Grade 1-5
    // competencies (021-place-value-g1-g5).
    expect(result.current).toHaveLength(26);
    expect(result.current?.every((m) => m.percentage === 0)).toBe(true);
  });

  it("reflects newly appended signals when refreshToken changes", () => {
    const { result, rerender } = renderHook(({ token }: { token: number }) => useMastery("alex", token), {
      initialProps: { token: 0 },
    });
    expect(result.current?.[0]?.percentage).toBe(0);

    for (let i = 0; i < 10; i++) {
      appendMasterySignal("alex", makeSignal({ questionId: `q${i}` }));
    }
    rerender({ token: 1 });

    expect(result.current?.[0]?.grades[0]?.percentage).toBe(100);
  });

  it("identifies each entry by its competencyId", () => {
    const { result } = renderHook(() => useMastery("alex"));
    expect(result.current?.[0]?.competencyId).toBe("math.addition.mental");
  });
});
