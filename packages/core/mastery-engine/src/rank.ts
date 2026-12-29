import type { CompetencyMastery } from "./types.js";

/**
 * Returns the given CompetencyMastery array sorted ascending by percentage (weakest first).
 * Pure — does not mutate the input array.
 */
export function rankWeakestCompetencies(masteries: CompetencyMastery[]): CompetencyMastery[] {
  return [...masteries].sort((a, b) => a.percentage - b.percentage);
}
