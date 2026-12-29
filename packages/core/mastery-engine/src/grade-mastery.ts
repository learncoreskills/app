import type { MasterySignal } from "@learncoreskills/plugin-engine";

import type { GradeMastery } from "./types.js";

export const MASTERY_THRESHOLD = 80; // provisional, FR-012
export const FAST_PASS_ATTEMPTS = 20; // provisional, FR-012
export const ROLLING_WINDOW = 50; // provisional, FR-012 (was MAX_ATTEMPTS_CONSIDERED)

function percentageOf(considered: MasterySignal[]): number {
  const correctCount = considered.filter((s) => s.correct).length;
  return (correctCount / considered.length) * 100;
}

/**
 * Computes mastery for one competency+grade from the given signal log. Pure: same signals array
 * (any order) always yields the same result.
 *
 * 024-syllabus-competency-score FR-004: fewer than FAST_PASS_ATTEMPTS (20) relevant signals ->
 * not-started. Otherwise, the most-recent-20 signals' percentage decides mastery (fast pass) if
 * it's >= MASTERY_THRESHOLD; otherwise falls back to the most-recent ROLLING_WINDOW (50, or fewer
 * if fewer exist) signals' percentage, comparing that rolling percentage instead.
 */
export function computeGradeMastery(
  signals: MasterySignal[],
  competencyId: string,
  grade: number,
): GradeMastery {
  const relevant = signals
    .filter((s) => s.competencyId === competencyId && s.grade === grade)
    .sort((a, b) => a.timestamp - b.timestamp);

  if (relevant.length < FAST_PASS_ATTEMPTS) {
    return {
      competencyId,
      grade,
      percentage: "not-started",
      attemptsConsidered: relevant.length,
      mastered: false,
    };
  }

  const fastPassWindow = relevant.slice(-FAST_PASS_ATTEMPTS);
  const fastPassPercentage = percentageOf(fastPassWindow);
  if (fastPassPercentage >= MASTERY_THRESHOLD) {
    return {
      competencyId,
      grade,
      percentage: fastPassPercentage,
      attemptsConsidered: fastPassWindow.length,
      mastered: true,
    };
  }

  const rollingWindow = relevant.slice(-ROLLING_WINDOW);
  const rollingPercentage = percentageOf(rollingWindow);

  return {
    competencyId,
    grade,
    percentage: rollingPercentage,
    attemptsConsidered: rollingWindow.length,
    mastered: rollingPercentage >= MASTERY_THRESHOLD,
  };
}
