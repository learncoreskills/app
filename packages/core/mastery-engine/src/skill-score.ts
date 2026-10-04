// 054-per-activity-scores. Weighted average of a skill's activity scores; pass rule reuses MASTERY_THRESHOLD.
import type { ActivityScore } from "./activity-score.js";
import { MASTERY_THRESHOLD } from "./grade-mastery.js";

export interface SkillScore {
  /** Σ(weight · activity %) / Σ weight; an unplayed activity counts as 0%. */
  percentage: number;
  status: "passed" | "not-yet";
}

/**
 * Skill score from its activities' own scores. Unplayed (undefined) = 0%; a weight that is not finite
 * or ≤ 0 counts as 1. Undefined when there are no activities or none has been played yet.
 */
export function computeSkillScore(
  activities: { score: ActivityScore | undefined; weight: number }[],
): SkillScore | undefined {
  if (activities.every((a) => a.score === undefined)) return undefined;
  let weighted = 0;
  let totalWeight = 0;
  for (const { score, weight } of activities) {
    const w = Number.isFinite(weight) && weight > 0 ? weight : 1;
    weighted += w * (score?.percentage ?? 0);
    totalWeight += w;
  }
  const percentage = weighted / totalWeight;
  return { percentage, status: percentage >= MASTERY_THRESHOLD ? "passed" : "not-yet" };
}
