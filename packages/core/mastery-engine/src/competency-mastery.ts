import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { computeTierMastery } from "./tier-mastery.js";
import type { CompetencyMastery } from "./types.js";

/**
 * Computes overall mastery for a competency: the average of computeTierMastery's percentage
 * across every tier 1..competency.tierCount, treating a "not-started" tier as 0. Pure.
 */
export function computeCompetencyMastery(
  signals: MasterySignal[],
  competency: Competency,
): CompetencyMastery {
  const tiers = Array.from({ length: competency.tierCount }, (_, i) =>
    computeTierMastery(signals, competency.id, i + 1),
  );

  const sum = tiers.reduce(
    (acc, tierMastery) => acc + (tierMastery.percentage === "not-started" ? 0 : tierMastery.percentage),
    0,
  );

  return { competencyId: competency.id, percentage: sum / tiers.length, tiers };
}
