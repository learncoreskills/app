import { describe, expect, it } from "vitest";

import { generateDivisionQuestion } from "../src/generate.js";

const SEEDS = Array.from({ length: 1000 }, (_, i) => i);
const TIERS = [1, 2, 3, 4, 5] as const;

describe("Tier 1 — divisor/quotient from factors 0-2", () => {
  it("divisor in 1..2 (never 0), quotient in 0..2, dividend exact", () => {
    for (const seed of SEEDS) {
      const q = generateDivisionQuestion(1, seed);
      expect(q.divisor).toBeGreaterThanOrEqual(1);
      expect(q.divisor).toBeLessThanOrEqual(2);
      expect(q.correctQuotient).toBeGreaterThanOrEqual(0);
      expect(q.correctQuotient).toBeLessThanOrEqual(2);
      expect(q.dividend).toBe(q.divisor * q.correctQuotient);
    }
  });
});

describe("Tier 2 — divisor/quotient from factors 0-5", () => {
  it("divisor in 1..5, quotient in 0..5, dividend exact", () => {
    for (const seed of SEEDS) {
      const q = generateDivisionQuestion(2, seed);
      expect(q.divisor).toBeGreaterThanOrEqual(1);
      expect(q.divisor).toBeLessThanOrEqual(5);
      expect(q.correctQuotient).toBeGreaterThanOrEqual(0);
      expect(q.correctQuotient).toBeLessThanOrEqual(5);
      expect(q.dividend).toBe(q.divisor * q.correctQuotient);
    }
  });
});

describe("Tier 3 — divisor/quotient from factors 0-10 (core times tables)", () => {
  it("divisor in 1..10, quotient in 0..10, dividend exact", () => {
    for (const seed of SEEDS) {
      const q = generateDivisionQuestion(3, seed);
      expect(q.divisor).toBeGreaterThanOrEqual(1);
      expect(q.divisor).toBeLessThanOrEqual(10);
      expect(q.correctQuotient).toBeGreaterThanOrEqual(0);
      expect(q.correctQuotient).toBeLessThanOrEqual(10);
      expect(q.dividend).toBe(q.divisor * q.correctQuotient);
    }
  });
});

describe("Tier 4 — divisor/quotient from factors 0-12 (extended times tables)", () => {
  it("divisor in 1..12, quotient in 0..12, dividend exact", () => {
    for (const seed of SEEDS) {
      const q = generateDivisionQuestion(4, seed);
      expect(q.divisor).toBeGreaterThanOrEqual(1);
      expect(q.divisor).toBeLessThanOrEqual(12);
      expect(q.correctQuotient).toBeGreaterThanOrEqual(0);
      expect(q.correctQuotient).toBeLessThanOrEqual(12);
      expect(q.dividend).toBe(q.divisor * q.correctQuotient);
    }
  });
});

describe("Tier 5 — divisor 1-9, quotient 11-20 (asymmetric, mirrors multiplication)", () => {
  it("divisor in 1..9, quotient in 11..20, dividend exact and <= 180", () => {
    for (const seed of SEEDS) {
      const q = generateDivisionQuestion(5, seed);
      expect(q.divisor).toBeGreaterThanOrEqual(1);
      expect(q.divisor).toBeLessThanOrEqual(9);
      expect(q.correctQuotient).toBeGreaterThanOrEqual(11);
      expect(q.correctQuotient).toBeLessThanOrEqual(20);
      expect(q.dividend).toBe(q.divisor * q.correctQuotient);
      expect(q.dividend).toBeLessThanOrEqual(180);
    }
  });
});

describe("divisor never 0, dividend always exactly divisible (all tiers)", () => {
  it.each(TIERS)("tier %i", (tier) => {
    for (const seed of SEEDS) {
      const q = generateDivisionQuestion(tier, seed);
      expect(q.divisor).not.toBe(0);
      expect(q.dividend % q.divisor).toBe(0);
    }
  });
});

describe("determinism", () => {
  it.each(TIERS)("tier %i: same (tier, seed) returns a deep-equal question", (tier) => {
    const a = generateDivisionQuestion(tier, 12345);
    const b = generateDivisionQuestion(tier, 12345);
    expect(a).toEqual(b);
  });
});

describe("invalid tier", () => {
  it.each([0, 6, 2.5])("throws for tier %s", (tier) => {
    expect(() => generateDivisionQuestion(tier, 1)).toThrow(/invalid tier/);
  });
});
