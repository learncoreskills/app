import { describe, expect, it } from "vitest";

import {
  LESSON_SLOTS,
  SLOT_COUNT,
  TECHNIQUE_COUNT,
  answerMatches,
  getSlotById,
  TECHNIQUES,
  TECHNIQUE_IDS,
  GENERATORS,
  generateLesson,
  reviewWeight,
  techniquesBefore,
} from "./index.js";
import { gcd, mulberry32 } from "./shared.js";

/** Independent evaluator for the ASCII expressions the generators print. */
function evaluate(expression: string): number {
  const js = expression
    .replace(/ ~$/, "")
    .replace(/last digit of (\d+) x (\d+)/, "(($1*$2)%10)")
    .replace(/(\d+)% as decimal/, "($1/100)")
    .replace(/([\d.]+) as %/, "($1*100)")
    .replace(/(\d+)\/(\d+) of (\d+)/, "($1/$2*$3)")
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
  it("has unique technique ids, one generator each, and a review at every 5th slot plus a final one", () => {
    expect(TECHNIQUE_COUNT).toBe(TECHNIQUE_IDS.length);
    expect(new Set(TECHNIQUE_IDS).size).toBe(TECHNIQUE_IDS.length);
    expect(TECHNIQUES).toHaveLength(TECHNIQUE_COUNT);
    expect(LESSON_SLOTS).toHaveLength(SLOT_COUNT);
    const reviews = LESSON_SLOTS.filter((s) => s.kind === "review");
    expect(SLOT_COUNT).toBe(TECHNIQUE_COUNT + reviews.length);
    for (const r of reviews.slice(0, -1)) expect(r.slot % 5).toBe(0);
    expect(LESSON_SLOTS.at(-1)!.kind).toBe("review");
    expect(reviews.map((s) => s.reviewNumber)).toEqual(reviews.map((_, i) => i + 1));
    expect(reviews.map((s) => s.id)).toEqual(reviews.map((_, i) => `review-${i + 1}`));
    for (const s of LESSON_SLOTS) expect(getSlotById(s.id)).toBe(s);
    expect(new Set(LESSON_SLOTS.map((s) => s.id)).size).toBe(SLOT_COUNT);
  });

  it("orders techniques stage by stage, easiest first", () => {
    const stages = TECHNIQUES.map((t) => t.stage);
    expect([...stages].sort()).toEqual(stages);
    expect(new Set(stages)).toEqual(new Set([1, 2, 3, 4, 5, 6]));
    const grades = TECHNIQUES.map((t) => t.sheetGrade);
    expect(TECHNIQUES[0]!.sheetGrade).toBe(0);
    expect(Math.max(...grades)).toBe(6);
    for (const t of TECHNIQUES) expect(t.targetSeconds).toBeGreaterThan(0);
    expect(techniquesBefore(5)).toHaveLength(4);
  });

  it("keeps the original anchors and adds the 091 techniques", () => {
    const slotOf = (id: string) => TECHNIQUES.find((t) => t.id === id)!.slot;
    expect(slotOf("count-on")).toBe(1);
    expect(slotOf("add-9")).toBe(6);
    for (const id of ["make-100", "add-99-101", "times-50", "div-8", "fraction-multiply", "size-check"]) {
      expect(TECHNIQUE_IDS).toContain(id);
    }
    expect(slotOf("add-sub-10")).toBeLessThan(slotOf("add-99-101"));
    expect(slotOf("times-25")).toBeLessThan(slotOf("times-75"));
    expect(slotOf("near-100-products")).toBeLessThan(slotOf("order-of-operations"));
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
        const exact = evaluate(q.expression);
        if (q.choices) {
          // estimate questions: the right option is a sensible estimate of the exact value
          expect(exact / q.answer, q.expression).toBeGreaterThan(0.8);
          expect(exact / q.answer, q.expression).toBeLessThan(1.25);
        } else {
          expect(exact, q.expression).toBeCloseTo(q.answer, 9);
        }
        if (q.fraction) {
          expect(q.answerText).toBe(`${q.fraction.num}/${q.fraction.den}`);
          expect(q.fraction.den).toBeGreaterThan(1);
          expect(gcd(q.fraction.num, q.fraction.den)).toBe(1);
          expect(q.fraction.num / q.fraction.den).toBeCloseTo(q.answer, 12);
          expect(q.steps.endsWith(q.answerText!), `${q.expression} | ${q.steps}`).toBe(true);
        } else {
          expect(lastNumber(q.steps), `${q.expression} | ${q.steps}`).toBeCloseTo(q.answer, 9);
        }
        expect(answerMatches(q, q.answerText ?? String(q.answer)), q.expression).toBe(true);
        if (q.choices) {
          expect(q.choices).toHaveLength(3);
          expect(new Set(q.choices).size).toBe(3);
          expect(q.choices.filter((c) => c === q.answerText)).toHaveLength(1);
        }
      }
    });

    it(`${id}: is deterministic by seed`, () => {
      const a = GENERATORS[id]!(mulberry32(11));
      const b = GENERATORS[id]!(mulberry32(11));
      expect(a).toEqual(b);
    });
  }

  it("fractions are reduced, equal fractions are accepted, wrong values are not", () => {
    const q = GENERATORS["fraction-multiply"]!(() => 0.5);
    expect(q.fraction).toBeDefined();
    const half = { expression: "x", answer: 0.5, answerText: "1/2", fraction: { num: 1, den: 2 }, steps: "1/2" };
    expect(answerMatches(half, "1/2")).toBe(true);
    expect(answerMatches(half, "2/4")).toBe(true);
    expect(answerMatches(half, "0.5")).toBe(true);
    expect(answerMatches(half, "0,5")).toBe(true);
    expect(answerMatches(half, "1/3")).toBe(false);
    expect(answerMatches(half, "abc")).toBe(false);
    expect(answerMatches({ expression: "x", answer: 8, steps: "8" }, "8.0")).toBe(true);
    expect(answerMatches({ expression: "x", answer: 0.35, steps: "0.35" }, "35/100")).toBe(true);
  });

  it("multiple-choice techniques are the two estimation ones only", () => {
    const mc = TECHNIQUE_IDS.filter((id) => GENERATORS[id]!(mulberry32(3)).choices !== undefined);
    expect(mc.sort()).toEqual(["round-before-calculating", "size-check"]);
  });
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
    const ids = techniquesBefore(Math.min(50, SLOT_COUNT)).map((t) => t.id);
    const stars: Record<string, number> = {};
    for (const id of ids) stars[id] = id === "count-on" ? 0 : 3;
    let weak = 0;
    let runs = 0;
    for (let i = 0; i < 200; i++) {
      weak += generateLesson(Math.min(50, SLOT_COUNT), `w${i}`, stars).speed.filter((q) => q.techniqueId === "count-on").length;
      runs += 1;
    }
    // With weight 4 vs 1 over 45 techniques and a cap of 3 the weak technique shows up
    // clearly more often than the uniform expectation (12 / 45 per lesson).
    expect(weak / runs).toBeGreaterThan((12 / 45) * 1.5);
    expect(weak / runs).toBeLessThanOrEqual(3);
  });

  it("rejects unknown slots", () => {
    expect(() => generateLesson(SLOT_COUNT + 1, "x")).toThrow();
  });
});
