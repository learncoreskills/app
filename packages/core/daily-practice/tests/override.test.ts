import { describe, expect, it } from "vitest";

import { generateDailySession } from "../src/daily-session.js";
import { countBy, makeMastery } from "./helpers.js";

describe("generateDailySession — forcedTier override (FR-006)", () => {
  it("uses forcedTier as the current tier instead of the derived one", () => {
    // Natural derivation would pick tier 1 (all tiers not-started); the parent forces tier 3.
    const mastery = makeMastery();
    const session = generateDailySession("math.addition.mental", mastery, { forcedTier: 3 });
    const byTier = countBy(session.blocks, (b) => b.tier);
    // Tier 3 is also not-started, so the swing rule sends both swing blocks to tier 2 (previous).
    expect(byTier).toEqual({ 2: 2, 3: 3 });
  });

  it("behaves exactly like User Story 1 when no options (or no forcedTier) are supplied", () => {
    const mastery = makeMastery({ mastered: [1, 2] });
    const withoutOptions = generateDailySession("math.addition.mental", mastery);
    const withEmptyOptions = generateDailySession("math.addition.mental", mastery, {});
    expect(withEmptyOptions).toEqual(withoutOptions);
  });

  it("throws when forcedTier is below the valid range", () => {
    const mastery = makeMastery();
    expect(() =>
      generateDailySession("math.addition.mental", mastery, { forcedTier: 0 }),
    ).toThrow();
  });

  it("throws when forcedTier is above the valid range", () => {
    const mastery = makeMastery();
    expect(() =>
      generateDailySession("math.addition.mental", mastery, {
        forcedTier: mastery.tiers.length + 1,
      }),
    ).toThrow();
  });

  it("throws when forcedTier is not an integer", () => {
    const mastery = makeMastery();
    expect(() =>
      generateDailySession("math.addition.mental", mastery, { forcedTier: 2.5 }),
    ).toThrow();
  });
});
