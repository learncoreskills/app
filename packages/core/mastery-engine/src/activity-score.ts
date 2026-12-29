// 054-per-activity-scores. Pass rule reused, not redefined: MASTERY_THRESHOLD (80), FAST_PASS_ATTEMPTS (20)
// and ROLLING_WINDOW (50) live in grade-mastery.ts and are applied through computeMasteryFraction.
import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { computeMasteryFraction } from "./mastery-fraction.js";

export interface ActivityScore {
  activityKey: string;
  correct: number;
  total: number;
  /** correct / total * 100. */
  percentage: number;
  status: "passed" | "not-yet";
}

/**
 * Score of one activity of a competency, from only the signals answered in that activity.
 * A signal without `activityKey` (recorded before 054) counts only for the competency's default
 * activity (`isDefaultActivity`), so existing progress is attributed, never lost or split.
 * Undefined while the activity has not cleared the attempt threshold (same rule as the skill fraction).
 */
export function computeActivityScore(
  signals: MasterySignal[],
  competency: Competency,
  activityKey: string,
  { isDefaultActivity }: { isDefaultActivity: boolean },
): ActivityScore | undefined {
  const own = signals.filter((s) =>
    s.activityKey === undefined ? isDefaultActivity : s.activityKey === activityKey,
  );
  const fraction = computeMasteryFraction(own, competency);
  if (fraction === undefined) return undefined;
  return {
    activityKey,
    correct: fraction.correct,
    total: fraction.total,
    percentage: fraction.total === 0 ? 0 : (fraction.correct / fraction.total) * 100,
    status: fraction.status,
  };
}
