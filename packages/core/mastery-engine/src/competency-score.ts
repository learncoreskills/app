import type { Competency } from "@learncoreskills/competency-model";
import { findCompetency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { computeGradeMastery } from "./grade-mastery.js";

export type CompetencyGradeScore =
  | { status: "not-evaluable" }
  | { status: "evaluable"; score: number; attemptsConsidered: number };

/**
 * Computes a competency's Competency Grade Score at one grade (024-syllabus-competency-score
 * FR-006/FR-007): a weighted combination of its configured `scoreInputs`. An `"activity"` input's
 * `id` is that activity's own primary Competency.id (curriculum.ts convention — MasterySignal has
 * no separate exercise/activity key, so an activity input's score is computed the same way as a
 * `"competency"` input's, via computeGradeMastery). A `"competency"` input's score is this same
 * function, recursively, on the referenced competency (cycles are a validated-away precondition
 * per detectPrerequisiteCycles, not a runtime guard here).
 *
 * No `scoreInputs` configured (empty/undefined) → "not-evaluable" — never invents inputs, never
 * throws (data-model.md validation rule). A recursive input that itself resolves to
 * "not-evaluable" contributes a score of 0 to the weighted sum rather than propagating upward.
 *
 * Equal-weight default and the weighted-combination formula are provisional (FR-012,
 * research.md §6) — reasonable starting parameters, not a validated final algorithm.
 */
export function computeCompetencyGradeScore(
  signals: MasterySignal[],
  competency: Competency,
  grade: number,
  allCompetencies: Competency[],
): CompetencyGradeScore {
  const inputs = competency.scoreInputs ?? [];
  if (inputs.length === 0) {
    return { status: "not-evaluable" };
  }

  let weightedSum = 0;
  let weightTotal = 0;
  let attemptsConsidered = 0;

  for (const input of inputs) {
    // Equal-weight default (FR-007): an input with no explicit weight gets a weight of 1, the
    // same as every other unweighted input — this only produces a genuine equal split when NONE
    // of the set's inputs specify a weight; a mix of weighted and unweighted inputs is handled
    // consistently by the same rule (an unweighted input among weighted ones defaults to 1).
    const weight = input.weight ?? 1;

    let inputScore = 0;
    if (input.kind === "activity") {
      const gradeMastery = computeGradeMastery(signals, input.id, grade);
      if (gradeMastery.percentage !== "not-started") {
        inputScore = gradeMastery.percentage;
        attemptsConsidered += gradeMastery.attemptsConsidered;
      }
    } else {
      const referenced = findCompetency(allCompetencies, input.id);
      if (referenced !== undefined) {
        const referencedScore = computeCompetencyGradeScore(signals, referenced, grade, allCompetencies);
        if (referencedScore.status === "evaluable") {
          inputScore = referencedScore.score;
          attemptsConsidered += referencedScore.attemptsConsidered;
        }
      }
    }

    weightedSum += inputScore * weight;
    weightTotal += weight;
  }

  return {
    status: "evaluable",
    // weightTotal > 0 always holds here: inputs is non-empty (checked above) and every weight is
    // either a validated positive number (data-model.md) or the equalShare default of 1.
    score: weightedSum / weightTotal,
    attemptsConsidered,
  };
}
