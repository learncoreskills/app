import { describe, expect, it } from "vitest";

import { generateDailySession } from "../src/daily-session.js";
import { countBy, makeMastery } from "./helpers.js";

describe("generateDailySession — current grade derivation", () => {
  it("derives the lowest grade that isn't mastered, not just the first mastered grade's neighbor", () => {
    // Grade 2 is mastered, but grade 1 is lower and also not mastered ("not-started") — the lowest
    // unmastered grade (1) wins, not grade 2.
    const mastery = makeMastery({ mastered: [2] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byGrade = countBy(session.blocks, (b) => b.grade);
    expect(byGrade).toEqual({ 1: 5 });
  });

  it("falls back to the highest grade when every grade is mastered", () => {
    const mastery = makeMastery({ mastered: [1, 2, 3, 4, 5] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byGrade = countBy(session.blocks, (b) => b.grade);
    expect(byGrade).toEqual({ 4: 2, 5: 3 });
  });
});

describe("generateDailySession — swing-grade rule (no floor/ceiling involved)", () => {
  it("mastered current grade: both swing blocks go to the next grade (via forcedGrade — natural derivation always skips past a mastered grade)", () => {
    const mastery = makeMastery({ mastered: [3] });
    const session = generateDailySession("math.addition.mental", mastery, { forcedGrade: 3 });
    const byGrade = countBy(session.blocks, (b) => b.grade);
    expect(byGrade).toEqual({ 3: 3, 4: 2 });
  });

  it("not-started current grade: both swing blocks go to the previous grade", () => {
    const mastery = makeMastery({ mastered: [1, 2] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byGrade = countBy(session.blocks, (b) => b.grade);
    expect(byGrade).toEqual({ 2: 2, 3: 3 });
  });

  it("attempted-but-not-mastered current grade: swing blocks split 1 next / 1 previous", () => {
    const mastery = makeMastery({ mastered: [1, 2], attempted: [{ grade: 3, percentage: 60 }] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byGrade = countBy(session.blocks, (b) => b.grade);
    expect(byGrade).toEqual({ 2: 1, 3: 3, 4: 1 });
  });
});

describe("generateDailySession — floor/ceiling redirection", () => {
  it("Grade 1 floor: swing blocks that would drop below grade 1 stay at grade 1 instead", () => {
    const mastery = makeMastery();
    const session = generateDailySession("math.addition.mental", mastery);
    const byGrade = countBy(session.blocks, (b) => b.grade);
    expect(byGrade).toEqual({ 1: 5 });
  });

  it("Grade 5 ceiling: swing blocks that would rise above grade 5 fall back to grade 4 instead", () => {
    const mastery = makeMastery({ mastered: [1, 2, 3, 4, 5] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byGrade = countBy(session.blocks, (b) => b.grade);
    expect(byGrade).toEqual({ 4: 2, 5: 3 });
  });
});

describe("generateDailySession — fixed output shape", () => {
  const mastery = makeMastery({ mastered: [1, 2], attempted: [{ grade: 3, percentage: 60 }] });

  it("always returns exactly 5 blocks totaling 50 questions", () => {
    const session = generateDailySession("math.addition.mental", mastery);
    expect(session.blocks.length).toBe(5);
    expect(session.blocks.reduce((n, b) => n + b.questionCount, 0)).toBe(50);
  });

  it("every block carries the given competencyId and a grade within range", () => {
    const session = generateDailySession("math.addition.mental", mastery);
    for (const block of session.blocks) {
      expect(block.competencyId).toBe("math.addition.mental");
      expect(block.grade).toBeGreaterThanOrEqual(1);
      expect(block.grade).toBeLessThanOrEqual(mastery.grades.length);
    }
  });

  it("is deterministic: the same input always yields a deep-equal result", () => {
    const a = generateDailySession("math.addition.mental", mastery);
    const b = generateDailySession("math.addition.mental", mastery);
    expect(a).toEqual(b);
  });

  it("throws if mastery.grades is empty", () => {
    const empty = { competencyId: "x", percentage: 0, grades: [] };
    expect(() => generateDailySession("x", empty)).toThrow();
  });
});
