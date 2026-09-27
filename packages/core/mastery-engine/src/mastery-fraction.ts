import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { computeGradeMastery } from "./grade-mastery.js";
import type { GradeMastery } from "./types.js";

export interface MasteryFraction {
  grade: number;
  status: "passed" | "not-yet";
  correct: number;
  total: number;
}

function toFraction(gradeMastery: GradeMastery, status: MasteryFraction["status"]): MasteryFraction {
  const total = gradeMastery.attemptsConsidered;
  const percentage = gradeMastery.percentage as number; // never "not-started" for a candidate grade
  const correct = Math.round((percentage / 100) * total);
  return { grade: gradeMastery.grade, status, correct, total };
}

/**
 * Derives the single score fraction shown alongside a competency's Passed/Not-yet status
 * (048-syllabus-progress-score, contracts/mastery-engine.contract.md). Reuses computeGradeMastery
 * as the sole source of truth: the first internal grade (ascending) reporting mastered:true wins
 * ("passed"); otherwise the highest-numbered grade that has cleared the fast-pass attempt
 * threshold (percentage is a number, not "not-started") wins ("not-yet"). A grade with attempts
 * below that threshold never yields a displayable fraction on its own — if no grade has cleared
 * it, there is no score to show at all (undefined), matching computeGradeMastery's own
 * not-started/started distinction rather than exposing a partial, sub-threshold ratio.
 */
export function computeMasteryFraction(
  signals: MasterySignal[],
  competency: Competency,
): MasteryFraction | undefined {
  const grades = Array.from({ length: competency.gradeCount }, (_, i) =>
    computeGradeMastery(signals, competency.id, i + 1),
  );

  const firstMastered = grades.find((g) => g.mastered);
  if (firstMastered !== undefined) return toFraction(firstMastered, "passed");

  const started = grades.filter((g) => g.percentage !== "not-started");
  const highestAttempted = started[started.length - 1];
  if (highestAttempted === undefined) return undefined;

  return toFraction(highestAttempted, "not-yet");
}
