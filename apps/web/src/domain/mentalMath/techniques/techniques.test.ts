import { describe, expect, it } from "vitest";

import {
  LESSON_SLOTS,
  TECHNIQUES,
  TECHNIQUE_IDS,
  GENERATORS,
  generateLesson,
  reviewWeight,
  techniquesBefore,
} from "./index.js";
import { mulberry32 } from "./shared.js";

/** Independent evaluator for the ASCII expressions the generators print. */
function evaluate(expression: string): number {
  const js = expression
    .replace(/(\d+(?:\.\d+)?)% of (\d+)/, "($1/100*$2)")
    .replace(/x/g, "*")
    .replace(/\^2/g, "**2");
  return Function(`"use strict"; return (${js});`)() as number;
}

function lastNumber(steps: string): number {
  const match = /(−?\d+(?:\.\d+)?)(?!.*\d)/.exec(steps);
  expect(match, steps).not.toBeNull();
  return Number(match![1]!.replace("−", "-"));
}

describe("catalogue", () => {
  it("has 48 techniques in 60 slots with a review at every 5th", () => {
    expect(TECHNIQUE_IDS).toHaveLength(48);
    expect(new Set(TECHNIQUE_IDS).size).toBe(48);
    expect(TECHNIQUES).toHaveLength(48);
    expect(LESSON_SLOTS).toHaveLength(60);
    const reviews = LESSON_SLOTS.filter((s) => s.kind === "review");
    expect(reviews.map((s) => s.slot)).toEqual([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60]);
    expect(reviews.map((s) => s.reviewNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it("matches the spec anchors", () => {
    const slotOf = (id: string) => TECHNIQUES.find((t) => t.id === id)!.slot;
    expect(slotOf("count-on")).toBe(1);
    expect(slotOf("add-9")).toBe(6);
    expect(slotOf("add-sub-10")).toBe(13);
    expect(slotOf("times-10-100")).toBe(26);
    expect(slotOf("div-10-100")).toBe(41);
    expect(slotOf("add-negative")).toBe(48);
    expect(slotOf("near-100-products")).toBe(59);
    expect(TECHNIQUES.find((t) => t.slot === 1)!.sheetGrade).toBe(0);
    expect(TECHNIQUES.at(-1)!.sheetGrade).toBe(6);
    expect(techniquesBefore(5)).toHaveLength(4);
  });

  it("has one generator per technique", () => {
    expect(Object.keys(GENERATORS).sort()).toEqual([...TECHNIQUE_IDS].sort());
  });
});

describe("generators", () => {
  for (const id of TECHNIQUE_IDS) {
    it(`${id}: answer matches the expression and steps end on the answer`, () => {
      const rand = mulberry32(7);
      for (let i = 0; i < 300; i++) {
        const q = GENERATORS[id]!(rand);
        expect(Number.isFinite(q.answer), q.expression).toBe(true);
        expect(evaluate(q.expression), q.expression).toBeCloseTo(q.answer, 9);
        expect(lastNumber(q.steps), `${q.expression} | ${q.steps}`).toBeCloseTo(q.answer, 9);
      }
    });
  }
});

describe("generateLesson", () => {
  it("is deterministic by seed and differs across seeds", () => {
    expect(generateLesson(6, "a")).toEqual(generateLesson(6, "a"));
    expect(generateLesson(6, "a")).not.toEqual(generateLesson(6, "b"));
  });

  it("technique lessons have 1 learn, 6 guided, 10 speed, all unique", () => {
    for (const def of LESSON_SLOTS.filter((s) => s.kind === "technique")) {
      for (const seed of ["s1", "s2", "s3"]) {
        const lesson = generateLesson(def.slot, seed);
        expect(lesson.techniqueId).toBe(def.techniqueId);
        expect(lesson.guided).toHaveLength(6);
        expect(lesson.speed).toHaveLength(10);
        const all = [lesson.learn!, ...lesson.guided, ...lesson.speed];
        expect(new Set(all.map((q) => q.expression)).size).toBe(17);
        for (const q of all) expect(q.techniqueId).toBe(def.techniqueId);
      }
    }
  });

  it("reviews have 12 unique questions from earlier techniques, max 3 each", () => {
    for (const def of LESSON_SLOTS.filter((s) => s.kind === "review")) {
      for (const seed of ["r1", "r2", "r3"]) {
        const lesson = generateLesson(def.slot, seed);
        expect(lesson.kind).toBe("review");
        expect(lesson.speed).toHaveLength(12);
        expect(new Set(lesson.speed.map((q) => q.expression)).size).toBe(12);
        const before = new Set(techniquesBefore(def.slot).map((t) => t.id));
        const counts = new Map<string, number>();
        for (const q of lesson.speed) {
          expect(before.has(q.techniqueId)).toBe(true);
          counts.set(q.techniqueId, (counts.get(q.techniqueId) ?? 0) + 1);
        }
        for (const n of counts.values()) expect(n).toBeLessThanOrEqual(3);
      }
    }
  });

  it("weights reviews towards techniques with fewer stars", () => {
    expect(reviewWeight(0)).toBe(4);
    expect(reviewWeight(3)).toBe(1);
    expect(reviewWeight(9)).toBe(1);
    const ids = techniquesBefore(50).map((t) => t.id);
    const stars: Record<string, number> = {};
    for (const id of ids) stars[id] = id === "count-on" ? 0 : 3;
    let weak = 0;
    let runs = 0;
    for (let i = 0; i < 200; i++) {
      weak += generateLesson(50, `w${i}`, stars).speed.filter((q) => q.techniqueId === "count-on").length;
      runs += 1;
    }
    // With weight 4 vs 1 over 45 techniques and a cap of 3 the weak technique shows up
    // clearly more often than the uniform expectation (12 / 45 per lesson).
    expect(weak / runs).toBeGreaterThan((12 / 45) * 1.8);
    expect(weak / runs).toBeLessThanOrEqual(3);
  });

  it("rejects unknown slots", () => {
    expect(() => generateLesson(61, "x")).toThrow();
  });
});
