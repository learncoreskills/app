import type { MasterySignal } from "@learncoreskills/plugin-engine";

import type { GradeMastery } from "./types.js";

const MIN_ATTEMPTS_FOR_PERCENTAGE = 5;
const MAX_ATTEMPTS_CONSIDERED = 50;
export const MASTERY_THRESHOLD = 90;

/**
 * Computes mastery for one competency+grade from the given signal log. Pure: same signals array
 * (any order) always yields the same result. Considers only the most recent
 * min(50, total) signals matching { competencyId, grade }, by timestamp.
 */
export function computeGradeMastery(
  signals: MasterySignal[],
  competencyId: string,
  grade: number,
): GradeMastery {
  const relevant = signals
    .filter((s) => s.competencyId === competencyId && s.grade === grade)
    .sort((a, b) => a.timestamp - b.timestamp);

  const considered = relevant.slice(-MAX_ATTEMPTS_CONSIDERED);
  const attemptsConsidered = considered.length;

  if (attemptsConsidered < MIN_ATTEMPTS_FOR_PERCENTAGE) {
    return { competencyId, grade, percentage: "not-started", attemptsConsidered, mastered: false };
  }

  const correctCount = considered.filter((s) => s.correct).length;
  const percentage = (correctCount / attemptsConsidered) * 100;

  return {
    competencyId,
    grade,
    percentage,
    attemptsConsidered,
    mastered: percentage >= MASTERY_THRESHOLD,
  };
}
