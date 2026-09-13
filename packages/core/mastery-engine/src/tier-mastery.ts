import type { MasterySignal } from "@learncoreskills/plugin-engine";

import type { TierMastery } from "./types.js";

const MIN_ATTEMPTS_FOR_PERCENTAGE = 5;
const MAX_ATTEMPTS_CONSIDERED = 10;
const MASTERY_THRESHOLD = 90;

/**
 * Computes mastery for one competency+tier from the given signal log. Pure: same signals array
 * (any order) always yields the same result. Considers only the most recent
 * min(10, total) signals matching { competencyId, tier }, by timestamp.
 */
export function computeTierMastery(
  signals: MasterySignal[],
  competencyId: string,
  tier: number,
): TierMastery {
  const relevant = signals
    .filter((s) => s.competencyId === competencyId && s.tier === tier)
    .sort((a, b) => a.timestamp - b.timestamp);

  const considered = relevant.slice(-MAX_ATTEMPTS_CONSIDERED);
  const attemptsConsidered = considered.length;

  if (attemptsConsidered < MIN_ATTEMPTS_FOR_PERCENTAGE) {
    return { competencyId, tier, percentage: "not-started", attemptsConsidered, mastered: false };
  }

  const correctCount = considered.filter((s) => s.correct).length;
  const percentage = (correctCount / attemptsConsidered) * 100;

  return {
    competencyId,
    tier,
    percentage,
    attemptsConsidered,
    mastered: percentage >= MASTERY_THRESHOLD,
  };
}
