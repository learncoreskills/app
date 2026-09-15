import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { computeGradeMastery } from "./grade-mastery.js";
import type { CompetencyMastery } from "./types.js";

/**
 * Computes overall mastery for a competency: the average of computeGradeMastery's percentage
 * across every grade 1..competency.gradeCount, treating a "not-started" grade as 0. Pure.
 */
export function computeCompetencyMastery(
  signals: MasterySignal[],
  competency: Competency,
): CompetencyMastery {
  const grades = Array.from({ length: competency.gradeCount }, (_, i) =>
    computeGradeMastery(signals, competency.id, i + 1),
  );

  const sum = grades.reduce(
    (acc, gradeMastery) => acc + (gradeMastery.percentage === "not-started" ? 0 : gradeMastery.percentage),
    0,
  );

  return { competencyId: competency.id, percentage: sum / grades.length, grades };
}
