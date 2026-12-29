import { describe, expect, it } from "vitest";

import { generateDailySession } from "../src/daily-session.js";
import { countBy, makeMastery } from "./helpers.js";

describe("generateDailySession — review guarantee (SC-002)", () => {
  it("not-started current grade above the floor: at least 2 blocks at the previous grade", () => {
    // Force current grade to 3 (not-started); grade 1-2 status is irrelevant to this rule.
    const mastery = makeMastery();
    const session = generateDailySession("math.addition.mental", mastery, { forcedGrade: 3 });
    const byGrade = countBy(session.blocks, (b) => b.grade);
    expect(byGrade[2]).toBeGreaterThanOrEqual(2);
  });

  it("Grade 5 ceiling, already mastered: at least 2 blocks at the previous grade", () => {
    const mastery = makeMastery({ mastered: [1, 2, 3, 4, 5] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byGrade = countBy(session.blocks, (b) => b.grade);
    expect(byGrade[4]).toBeGreaterThanOrEqual(2);
    expect(byGrade[4]).toBe(2);
  });

  it("attempted-but-not-mastered current grade above the floor: at least 1 block at the previous grade", () => {
    const mastery = makeMastery({ mastered: [1, 2], attempted: [{ grade: 3, percentage: 60 }] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byGrade = countBy(session.blocks, (b) => b.grade);
    expect(byGrade[2]).toBeGreaterThanOrEqual(1);
    expect(byGrade[2]).toBe(1);
  });
});
