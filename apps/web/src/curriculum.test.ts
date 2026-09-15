import { describe, expect, it } from "vitest";

import {
  baselineConcreteArithmeticCompetency,
  mentalAdditionCompetency,
  mentalSubtractionCompetency,
} from "./curriculum.js";

/**
 * prerequisiteIds is documented (packages/core/competency-model/src/types.ts) as "a soft
 * recommendation signal only — MUST NEVER be treated as a hard gate by any consumer". This file
 * only checks the *data* is as intended (017-baseline-mastery-tracking's new soft prerequisites);
 * the actual behavioral guarantee — that a baseline module and a Grade 1 module are both
 * immediately practicable regardless of prior mastery in the other — is proven end-to-end in
 * App.test.tsx ("lets a child with existing Grade 1 mastery immediately start a baseline module,
 * and vice versa"), since neither GradePicker nor PracticeSession ever reads prerequisiteIds at
 * all (both take a plain `exercises`/`selections` list with no mastery-aware filtering).
 */
describe("prerequisiteIds is a soft recommendation signal only, never a hard gate", () => {
  it("mentalAdditionCompetency and mentalSubtractionCompetency declare the baseline concrete-arithmetic skill as a soft prerequisite", () => {
    expect(mentalAdditionCompetency.prerequisiteIds).toEqual([
      baselineConcreteArithmeticCompetency.id,
    ]);
    expect(mentalSubtractionCompetency.prerequisiteIds).toEqual([
      "math.addition.mental",
      baselineConcreteArithmeticCompetency.id,
    ]);
  });

  it("baseline competencies declare no prerequisites of their own (the earliest tier)", () => {
    expect(baselineConcreteArithmeticCompetency.prerequisiteIds).toEqual([]);
  });
});
