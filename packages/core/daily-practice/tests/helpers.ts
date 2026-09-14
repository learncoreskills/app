import type { CompetencyMastery, TierMastery } from "@learncoreskills/mastery-engine";

interface MakeMasteryOptions {
  tierCount?: number;
  competencyId?: string;
  /** Tiers to mark mastered (percentage 95, attemptsConsidered 10). */
  mastered?: number[];
  /** Tiers to mark not-started. This is also the default for any tier not otherwise listed. */
  notStarted?: number[];
  /** Tiers with a specific attempted-but-possibly-not-mastered percentage. */
  attempted?: { tier: number; percentage: number }[];
}

const DEFAULT_TIER_COUNT = 5;
const DEFAULT_COMPETENCY_ID = "math.addition.mental";
const MASTERED_PERCENTAGE = 95;
const ATTEMPTS_CONSIDERED = 10;

export function makeMastery(options: MakeMasteryOptions = {}): CompetencyMastery {
  const {
    tierCount = DEFAULT_TIER_COUNT,
    competencyId = DEFAULT_COMPETENCY_ID,
    mastered = [],
    attempted = [],
  } = options;

  const tiers: TierMastery[] = Array.from({ length: tierCount }, (_, i) => {
    const tier = i + 1;
    const attemptedEntry = attempted.find((entry) => entry.tier === tier);
    if (attemptedEntry) {
      return {
        competencyId,
        tier,
        percentage: attemptedEntry.percentage,
        attemptsConsidered: ATTEMPTS_CONSIDERED,
        mastered: attemptedEntry.percentage >= 90,
      };
    }
    if (mastered.includes(tier)) {
      return {
        competencyId,
        tier,
        percentage: MASTERED_PERCENTAGE,
        attemptsConsidered: ATTEMPTS_CONSIDERED,
        mastered: true,
      };
    }
    return {
      competencyId,
      tier,
      percentage: "not-started",
      attemptsConsidered: 0,
      mastered: false,
    };
  });

  const percentage =
    tiers.reduce((sum, t) => sum + (t.percentage === "not-started" ? 0 : t.percentage), 0) /
    tiers.length;

  return { competencyId, percentage, tiers };
}

export function countBy<T>(items: T[], keyFn: (item: T) => number): Record<number, number> {
  const result: Record<number, number> = {};
  for (const item of items) {
    const key = keyFn(item);
    result[key] = (result[key] ?? 0) + 1;
  }
  return result;
}
