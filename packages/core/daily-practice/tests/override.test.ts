import { describe, expect, it } from "vitest";

import { generateDailySession } from "../src/daily-session.js";
import { countBy, makeMastery } from "./helpers.js";

describe("generateDailySession — forcedGrade override (FR-006)", () => {
  it("uses forcedGrade as the current grade instead of the derived one", () => {
    // Natural derivation would pick grade 1 (all grades not-started); the parent forces grade 3.
    const mastery = makeMastery();
    const session = generateDailySession("math.addition.mental", mastery, { forcedGrade: 3 });
    const byGrade = countBy(session.blocks, (b) => b.grade);
    // Grade 3 is also not-started, so the swing rule sends both swing blocks to grade 2 (previous).
    expect(byGrade).toEqual({ 2: 2, 3: 3 });
  });

  it("behaves exactly like User Story 1 when no options (or no forcedGrade) are supplied", () => {
    const mastery = makeMastery({ mastered: [1, 2] });
    const withoutOptions = generateDailySession("math.addition.mental", mastery);
    const withEmptyOptions = generateDailySession("math.addition.mental", mastery, {});
    expect(withEmptyOptions).toEqual(withoutOptions);
  });

  it("throws when forcedGrade is below the valid range", () => {
    const mastery = makeMastery();
    expect(() =>
      generateDailySession("math.addition.mental", mastery, { forcedGrade: 0 }),
    ).toThrow();
  });

  it("throws when forcedGrade is above the valid range", () => {
    const mastery = makeMastery();
    expect(() =>
      generateDailySession("math.addition.mental", mastery, {
        forcedGrade: mastery.grades.length + 1,
      }),
    ).toThrow();
  });

  it("throws when forcedGrade is not an integer", () => {
    const mastery = makeMastery();
    expect(() =>
      generateDailySession("math.addition.mental", mastery, { forcedGrade: 2.5 }),
    ).toThrow();
  });
});
