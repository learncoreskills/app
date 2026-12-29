import { describe, expect, it } from "vitest";

import { generateMentalMathSheet } from "./mentalMathSheet.js";
import { formatCents, generateLevelSheet, isMentalMathLevelId, LEVEL_IDS, type LevelExercise } from "./levelSheet.js";

/** Operand or answer as exact hundredths: "(-3.5)" → -350, "2.4" → 240. */
const cents = (s: string): number => Math.round(Number(s.replace(/[()]/g, "")) * 100);

/** Check one exercise with exact integer arithmetic on hundredths. */
function assertCorrect({ expression, answer }: LevelExercise): void {
  const [a, op, b] = expression.split(" ") as [string, string, string];
  const x = cents(a);
  const y = cents(b);
  const r = cents(answer);
  if (op === "+") expect(x + y).toBe(r);
  if (op === "-") expect(x - y).toBe(r);
  // `+ 0` turns -0 (e.g. 0 x negative) into 0, which is what the sheet displays.
  if (op === "x") expect((x * y) / 100 + 0).toBe(r);
  if (op === "/") {
    expect(y).not.toBe(0);
    expect((r * y) / 100).toBe(x); // exact division
  }
}

const count = (sheet: LevelExercise[], op: string) =>
  sheet.filter((e) => e.expression.split(" ")[1] === op).length;

describe("formatCents", () => {
  it("drops trailing zeros and keeps up to 2 decimals", () => {
    expect(formatCents(300)).toBe("3");
    expect(formatCents(350)).toBe("3.5");
    expect(formatCents(305)).toBe("3.05");
    expect(formatCents(1234)).toBe("12.34");
  });
});

describe("generateLevelSheet", () => {
  it("has seven levels, k through 6", () => {
    expect([...LEVEL_IDS]).toEqual(["k", "1", "2", "3", "4", "5", "6"]);
    expect(isMentalMathLevelId("5")).toBe(true);
    expect(isMentalMathLevelId("7")).toBe(false);
  });

  it("is deterministic per (level, seed) and differs across levels and seeds", () => {
    expect(generateLevelSheet("5", "2026-10-31")).toEqual(generateLevelSheet("5", "2026-10-31"));
    expect(generateLevelSheet("5", "a")).not.toEqual(generateLevelSheet("5", "b"));
    expect(generateLevelSheet("4", "a")).not.toEqual(generateLevelSheet("5", "a"));
  });

  it("returns 100 unique, correct questions for every level", () => {
    for (const level of LEVEL_IDS) {
      for (let i = 0; i < 5; i++) {
        const sheet = generateLevelSheet(level, `s-${i}`);
        expect(sheet).toHaveLength(100);
        expect(new Set(sheet.map((e) => e.expression)).size).toBe(100);
        sheet.forEach(assertCorrect);
      }
    }
  });

  it("level 3 is exactly the original grades 3–4 sheet", () => {
    const original = generateMentalMathSheet("2026-10-31").map((e) => ({
      expression: e.expression,
      answer: String(e.score),
    }));
    expect(generateLevelSheet("3", "2026-10-31")).toEqual(original);
  });

  it("k: additions and subtractions within 20, 50 of each", () => {
    for (let i = 0; i < 10; i++) {
      const sheet = generateLevelSheet("k", `k-${i}`);
      expect(count(sheet, "+")).toBe(50);
      expect(count(sheet, "-")).toBe(50);
      for (const e of sheet) {
        const [a, , b] = e.expression.split(" ").map(Number) as [number, string, number];
        expect(a).toBeLessThanOrEqual(20);
        expect(Number(e.answer)).toBeGreaterThanOrEqual(0);
        expect(Math.max(a, b)).toBeLessThanOrEqual(20);
      }
    }
  });

  it("1: additions and subtractions within 100, 50 of each", () => {
    for (let i = 0; i < 10; i++) {
      const sheet = generateLevelSheet("1", `one-${i}`);
      expect(count(sheet, "+")).toBe(50);
      expect(count(sheet, "-")).toBe(50);
      for (const e of sheet) {
        const [a, , b] = e.expression.split(" ").map(Number) as [number, string, number];
        expect(Math.max(a, b)).toBeLessThanOrEqual(100);
        expect(Number(e.answer)).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("2: within 1000 with +, − and x (34 + 33 + 33)", () => {
    for (let i = 0; i < 10; i++) {
      const sheet = generateLevelSheet("2", `two-${i}`);
      expect(count(sheet, "+")).toBe(34);
      expect(count(sheet, "-")).toBe(33);
      expect(count(sheet, "x")).toBe(33);
      for (const e of sheet) {
        expect(Number(e.answer)).toBeLessThanOrEqual(1000);
        expect(Number(e.answer)).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("4: more multiplication (40 x), 20 of each other operation", () => {
    for (let i = 0; i < 10; i++) {
      const sheet = generateLevelSheet("4", `four-${i}`);
      expect(count(sheet, "+")).toBe(20);
      expect(count(sheet, "-")).toBe(20);
      expect(count(sheet, "x")).toBe(40);
      expect(count(sheet, "/")).toBe(20);
    }
  });

  it("5: signed whole numbers, 25 per operation, negatives appear", () => {
    let negatives = 0;
    for (let i = 0; i < 10; i++) {
      const sheet = generateLevelSheet("5", `signed-${i}`);
      for (const op of ["+", "-", "x", "/"]) expect(count(sheet, op)).toBe(25);
      for (const e of sheet) {
        expect(e.expression).toMatch(/^\(?-?\d+\)? [+\-x/] \(?-?\d+\)?$/);
        expect(e.answer).toMatch(/^-?\d+$/);
        if (e.answer.startsWith("-")) negatives++;
      }
    }
    expect(negatives).toBeGreaterThan(0);
  });

  it("6: signed numbers with decimals of 1 or 2 digits, tenths and hundredths both appear", () => {
    let tenths = 0;
    let hundredths = 0;
    for (let i = 0; i < 10; i++) {
      const sheet = generateLevelSheet("6", `dec-${i}`);
      for (const op of ["+", "-", "x", "/"]) expect(count(sheet, op)).toBe(25);
      for (const e of sheet) {
        expect(e.expression).toMatch(/^\(?-?\d+(\.\d{1,2})?\)? [+\-x/] \(?-?\d+(\.\d{1,2})?\)?$/);
        expect(e.answer).toMatch(/^-?\d+(\.\d{1,2})?$/);
        assertCorrect(e);
        if (/\.\d(?!\d)/.test(e.expression)) tenths++;
        if (/\.\d\d/.test(e.expression)) hundredths++;
      }
    }
    expect(tenths).toBeGreaterThan(0);
    expect(hundredths).toBeGreaterThan(0);
  });
});
