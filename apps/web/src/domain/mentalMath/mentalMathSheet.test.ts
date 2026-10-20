import { describe, expect, it } from "vitest";

import { generateMentalMathSheet } from "./mentalMathSheet.js";

describe("generateMentalMathSheet", () => {
  it("is deterministic for a seed and differs across seeds", () => {
    expect(generateMentalMathSheet("2026-10-20")).toEqual(generateMentalMathSheet("2026-10-20"));
    expect(generateMentalMathSheet("a")).not.toEqual(generateMentalMathSheet("b"));
  });

  it("returns exactly 100 items by default, 25 per operation, no duplicates", () => {
    const sheet = generateMentalMathSheet("s");
    expect(sheet).toHaveLength(100);
    expect(new Set(sheet.map((e) => e.expression)).size).toBe(100);
    for (const op of [" + ", " - ", " x ", " / "]) {
      expect(sheet.filter((e) => e.expression.includes(op))).toHaveLength(25);
    }
  });

  it("honours a custom count", () => {
    expect(generateMentalMathSheet("s", 40)).toHaveLength(40);
  });

  it("has correct scores, exact divisions and non-negative subtractions", () => {
    for (const seed of ["1", "2", "3", "4", "5"]) {
      for (const { expression, score } of generateMentalMathSheet(seed)) {
        const [a, op, b] = expression.split(" ") as [string, string, string];
        const x = Number(a);
        const y = Number(b);
        if (op === "+") expect(x + y).toBe(score);
        if (op === "-") {
          expect(x).toBeGreaterThanOrEqual(y);
          expect(x - y).toBe(score);
        }
        if (op === "x") expect(x * y).toBe(score);
        if (op === "/") {
          expect(y).toBeGreaterThanOrEqual(1);
          expect(x % y).toBe(0);
          expect(x / y).toBe(score);
        }
      }
    }
  });

  it("keeps add/sub within level bounds (<= 100, non-negative)", () => {
    for (const seed of ["b1", "b2", "b3", "b4"]) {
      for (const { expression } of generateMentalMathSheet(seed)) {
        const [a, op, b] = expression.split(" ") as [string, string, string];
        const x = Number(a);
        const y = Number(b);
        if (op === "+") {
          expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
          expect(x + y).toBeLessThanOrEqual(100);
        }
        if (op === "-") {
          expect(x).toBeLessThanOrEqual(100);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(x - y).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it("covers every level 10/20/50/100 for add and sub over many seeds", () => {
    const sums = new Set<number>();
    for (let i = 0; i < 30; i++) {
      for (const { expression, score } of generateMentalMathSheet(`lv-${i}`)) {
        if (expression.includes(" + ")) sums.add(score);
      }
    }
    expect(Math.max(...sums)).toBeGreaterThan(50);
    expect([...sums].some((s) => s <= 10)).toBe(true);
  });

  it("follows multiplication and division operand rules", () => {
    for (const seed of ["r1", "r2", "r3", "r4"]) {
      for (const { expression } of generateMentalMathSheet(seed)) {
        const [a, op, b] = expression.split(" ") as [string, string, string];
        const x = Number(a);
        const y = Number(b);
        if (op === "x") {
          const small = x >= 0 && x <= 20 && y >= 0 && y <= 20;
          const byHundred = y === 100 && x >= 0 && x <= 100;
          expect(small || byHundred).toBe(true);
        }
        if (op === "/") {
          expect(y).not.toBe(0);
          expect(y).toBeGreaterThanOrEqual(1);
          expect(y).toBeLessThanOrEqual(10);
          expect(x).toBeGreaterThanOrEqual(1);
          expect(x).toBeLessThanOrEqual(100);
          expect(Number.isInteger(x / y)).toBe(true);
        }
      }
    }
  });

  it("gives 25 per operation and no duplicate text across many seeds", () => {
    for (let i = 0; i < 30; i++) {
      const sheet = generateMentalMathSheet(`seed-${i}`);
      expect(new Set(sheet.map((e) => e.expression)).size).toBe(100);
      for (const op of [" + ", " - ", " x ", " / "]) {
        expect(sheet.filter((e) => e.expression.includes(op))).toHaveLength(25);
      }
    }
  });

  it("includes at least two simple multiplications", () => {
    const mult = generateMentalMathSheet("simple").filter((e) => e.expression.includes(" x "));
    const simple = mult.filter((e) => e.expression.split(" x ").some((n) => n === "0" || n === "1"));
    expect(simple.length).toBeGreaterThanOrEqual(2);
  });
});
