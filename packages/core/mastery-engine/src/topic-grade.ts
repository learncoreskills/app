import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { computeGradeMastery, MASTERY_THRESHOLD } from "./grade-mastery.js";

/** Below this % at the current grade, the next session for that topic moves down one grade. */
export const WEAK_THRESHOLD = 50;

/**
 * Derives the grade a topic (competency) should be practiced at next, purely from the child's
 * existing signal log — no stored per-topic grade exists; this is recomputed on demand
 * (019-per-topic-grade-progression data-model.md §1).
 *
 * - A single-level topic (competency.gradeCount <= 1, e.g. a baseline-tier skill) always returns
 *   1 — there is nothing to adapt (spec.md FR-015).
 * - Never attempted (no signal in `signals` matches competency.id): returns `schoolGradeFloor`,
 *   clamped to [1, competency.gradeCount] (spec.md FR-005).
 * - Otherwise: takes the grade of the most-recent-by-timestamp signal for this competency, then
 *   re-applies computeGradeMastery's existing rolling window to that grade — >=MASTERY_THRESHOLD
 *   moves up one grade (capped at gradeCount), <WEAK_THRESHOLD moves down one grade (floored at
 *   1), "not-started" (fewer than 20 qualifying attempts) or anything in between leaves the grade
 *   unchanged (spec.md FR-006).
 *
 * Pure: no Date.now(), no randomness, no I/O. `signals` should be the child's full, unfiltered
 * signal log — this function does its own filtering by competency.id.
 */
export function deriveTopicGrade(
  signals: MasterySignal[],
  competency: Competency,
  schoolGradeFloor: number,
): number {
  if (competency.gradeCount <= 1) {
    return 1;
  }

  const relevant = signals.filter((s) => s.competencyId === competency.id);
  if (relevant.length === 0) {
    return Math.min(Math.max(schoolGradeFloor, 1), competency.gradeCount);
  }

  const lastGrade = relevant.reduce((latest, s) =>
    s.timestamp > latest.timestamp ? s : latest,
  ).grade;

  const gradeMastery = computeGradeMastery(signals, competency.id, lastGrade);
  if (gradeMastery.percentage === "not-started") {
    return lastGrade;
  }
  if (gradeMastery.percentage >= MASTERY_THRESHOLD) {
    return Math.min(lastGrade + 1, competency.gradeCount);
  }
  if (gradeMastery.percentage < WEAK_THRESHOLD) {
    return Math.max(lastGrade - 1, 1);
  }
  return lastGrade;
}
