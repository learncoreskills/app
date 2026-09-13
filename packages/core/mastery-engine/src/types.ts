export interface TierMastery {
  competencyId: string;
  tier: number;
  /** "not-started" when fewer than 5 attempts have been recorded at this tier. */
  percentage: number | "not-started";
  /** min(10, total attempts recorded at this competency+tier). */
  attemptsConsidered: number;
  /** true iff percentage is a number >= 90. Always false when percentage is "not-started". */
  mastered: boolean;
}

export interface CompetencyMastery {
  competencyId: string;
  /** Average of every tier's percentage (1..tierCount), "not-started" tiers counted as 0. */
  percentage: number;
  tiers: TierMastery[];
}
