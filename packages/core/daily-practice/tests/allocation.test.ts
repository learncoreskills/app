import { describe, expect, it } from "vitest";

import { generateDailySession } from "../src/daily-session.js";
import { countBy, makeMastery } from "./helpers.js";

describe("generateDailySession — current tier derivation", () => {
  it("derives the lowest tier that isn't mastered, not just the first mastered tier's neighbor", () => {
    // Tier 2 is mastered, but tier 1 is lower and also not mastered ("not-started") — the lowest
    // unmastered tier (1) wins, not tier 2.
    const mastery = makeMastery({ mastered: [2] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byTier = countBy(session.blocks, (b) => b.tier);
    expect(byTier).toEqual({ 1: 5 });
  });

  it("falls back to the highest tier when every tier is mastered", () => {
    const mastery = makeMastery({ mastered: [1, 2, 3, 4, 5] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byTier = countBy(session.blocks, (b) => b.tier);
    expect(byTier).toEqual({ 4: 2, 5: 3 });
  });
});

describe("generateDailySession — swing-tier rule (no floor/ceiling involved)", () => {
  it("mastered current tier: both swing blocks go to the next tier (via forcedTier — natural derivation always skips past a mastered tier)", () => {
    const mastery = makeMastery({ mastered: [3] });
    const session = generateDailySession("math.addition.mental", mastery, { forcedTier: 3 });
    const byTier = countBy(session.blocks, (b) => b.tier);
    expect(byTier).toEqual({ 3: 3, 4: 2 });
  });

  it("not-started current tier: both swing blocks go to the previous tier", () => {
    const mastery = makeMastery({ mastered: [1, 2] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byTier = countBy(session.blocks, (b) => b.tier);
    expect(byTier).toEqual({ 2: 2, 3: 3 });
  });

  it("attempted-but-not-mastered current tier: swing blocks split 1 next / 1 previous", () => {
    const mastery = makeMastery({ mastered: [1, 2], attempted: [{ tier: 3, percentage: 60 }] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byTier = countBy(session.blocks, (b) => b.tier);
    expect(byTier).toEqual({ 2: 1, 3: 3, 4: 1 });
  });
});

describe("generateDailySession — floor/ceiling redirection", () => {
  it("Tier 1 floor: swing blocks that would drop below tier 1 stay at tier 1 instead", () => {
    const mastery = makeMastery();
    const session = generateDailySession("math.addition.mental", mastery);
    const byTier = countBy(session.blocks, (b) => b.tier);
    expect(byTier).toEqual({ 1: 5 });
  });

  it("Tier 5 ceiling: swing blocks that would rise above tier 5 fall back to tier 4 instead", () => {
    const mastery = makeMastery({ mastered: [1, 2, 3, 4, 5] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byTier = countBy(session.blocks, (b) => b.tier);
    expect(byTier).toEqual({ 4: 2, 5: 3 });
  });
});

describe("generateDailySession — fixed output shape", () => {
  const mastery = makeMastery({ mastered: [1, 2], attempted: [{ tier: 3, percentage: 60 }] });

  it("always returns exactly 5 blocks totaling 50 questions", () => {
    const session = generateDailySession("math.addition.mental", mastery);
    expect(session.blocks.length).toBe(5);
    expect(session.blocks.reduce((n, b) => n + b.questionCount, 0)).toBe(50);
  });

  it("every block carries the given competencyId and a tier within range", () => {
    const session = generateDailySession("math.addition.mental", mastery);
    for (const block of session.blocks) {
      expect(block.competencyId).toBe("math.addition.mental");
      expect(block.tier).toBeGreaterThanOrEqual(1);
      expect(block.tier).toBeLessThanOrEqual(mastery.tiers.length);
    }
  });

  it("is deterministic: the same input always yields a deep-equal result", () => {
    const a = generateDailySession("math.addition.mental", mastery);
    const b = generateDailySession("math.addition.mental", mastery);
    expect(a).toEqual(b);
  });

  it("throws if mastery.tiers is empty", () => {
    const empty = { competencyId: "x", percentage: 0, tiers: [] };
    expect(() => generateDailySession("x", empty)).toThrow();
  });
});
