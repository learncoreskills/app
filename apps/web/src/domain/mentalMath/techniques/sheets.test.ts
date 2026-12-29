import { describe, expect, it } from "vitest";

import { answerMatches, generateDrill, generateTechniqueSheet, LESSON_SLOTS, sourceTechniqueIds } from "./index.js";

const ids = LESSON_SLOTS.map((s) => s.id);

describe("generateTechniqueSheet", () => {
  it("is deterministic and has 100 questions by default", () => {
    const a = generateTechniqueSheet("add-9", "s1");
    expect(a).toHaveLength(100);
    expect(generateTechniqueSheet("add-9", "s1")).toEqual(a);
    expect(generateTechniqueSheet("add-9", "s2")).not.toEqual(a);
  });

  it.each(ids)("%s: correct answers, 100 questions", (id) => {
    const sheet = generateTechniqueSheet(id, "t");
    expect(sheet).toHaveLength(100);
    for (const q of sheet) {
      if (q.choices) expect(q.answerLabel).toMatch(/^[A-F]$/);
      else expect(answerMatches(q, q.answerLabel)).toBe(true);
    }
  });

  it("has unique question text where the range allows", () => {
    const sheet = generateTechniqueSheet("add-left-to-right", "u");
    expect(new Set(sheet.map((q) => q.expression)).size).toBe(100);
  });

  it("repeats rather than fails when a technique has few questions", () => {
    expect(generateTechniqueSheet("times-0-1", "r")).toHaveLength(100);
  });

  it("labels multiple choice with a letter matching the right choice", () => {
    const sheet = generateTechniqueSheet("round-before-calculating", "m");
    const mc = sheet.filter((q) => q.choices);
    for (const q of mc) expect(q.choices![q.answerLabel.charCodeAt(0) - 65]).toBe(q.answerText);
  });

  it("prints fractions reduced as a/b", () => {
    const sheet = generateTechniqueSheet("fraction-add-same", "f");
    for (const q of sheet) if (q.fraction) expect(q.answerLabel).toBe(`${q.fraction.num}/${q.fraction.den}`);
  });

  it("mixes earlier techniques in a review and names them", () => {
    const earlier = new Set(sourceTechniqueIds("review-1"));
    const sheet = generateTechniqueSheet("review-1", "x");
    expect(new Set(sheet.map((q) => q.techniqueId)).size).toBeGreaterThan(1);
    for (const q of sheet) expect(earlier.has(q.techniqueId)).toBe(true);
  });

  it("rejects unknown ids", () => {
    expect(() => generateTechniqueSheet("nope", "x")).toThrow();
  });
});

describe("generateDrill", () => {
  it("returns the asked count, deterministic per seed, with correct answers", () => {
    const d = generateDrill("make-10", "a", 20);
    expect(d).toHaveLength(20);
    expect(generateDrill("make-10", "a", 20)).toEqual(d);
    for (const q of d) expect(answerMatches(q, q.answerText ?? String(q.answer))).toBe(true);
  });
});
