import { describe, expect, it } from "vitest";

import { generateDailySession } from "../src/daily-session.js";
import { countBy, makeMastery } from "./helpers.js";

describe("generateDailySession — review guarantee (SC-002)", () => {
  it("not-started current tier above the floor: at least 2 blocks at the previous tier", () => {
    // Force current tier to 3 (not-started); tier 1-2 status is irrelevant to this rule.
    const mastery = makeMastery();
    const session = generateDailySession("math.addition.mental", mastery, { forcedTier: 3 });
    const byTier = countBy(session.blocks, (b) => b.tier);
    expect(byTier[2]).toBeGreaterThanOrEqual(2);
  });

  it("Tier 5 ceiling, already mastered: at least 2 blocks at the previous tier", () => {
    const mastery = makeMastery({ mastered: [1, 2, 3, 4, 5] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byTier = countBy(session.blocks, (b) => b.tier);
    expect(byTier[4]).toBeGreaterThanOrEqual(2);
    expect(byTier[4]).toBe(2);
  });

  it("attempted-but-not-mastered current tier above the floor: at least 1 block at the previous tier", () => {
    const mastery = makeMastery({ mastered: [1, 2], attempted: [{ tier: 3, percentage: 60 }] });
    const session = generateDailySession("math.addition.mental", mastery);
    const byTier = countBy(session.blocks, (b) => b.tier);
    expect(byTier[2]).toBeGreaterThanOrEqual(1);
    expect(byTier[2]).toBe(1);
  });
});
