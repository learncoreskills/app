import type { Competency } from "@learncoreskills/competency-model";

/**
 * True iff tier is an integer within the competency's own 1..tierCount scale. Pure, never
 * throws. Plugins call this as the first line of generateQuestion to reject a tier their
 * competency doesn't define, rather than inventing their own scale.
 */
export function isValidTier(competency: Competency, tier: number): boolean {
  return Number.isInteger(tier) && tier >= 1 && tier <= competency.tierCount;
}
