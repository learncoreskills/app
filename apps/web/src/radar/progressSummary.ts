import type { SchoolGrade } from "@learncoreskills/profiles";

import type { MathematicsAreaProgress } from "./mathematicsRadar.js";

/** An area at or above this percentage is reported as a strength (046 US4). */
export const STRENGTH_THRESHOLD = 80;
/** A practised area below this percentage is reported as something to work on (046 US4). */
export const WORK_ON_THRESHOLD = 50;

export interface AreaRef {
  areaKey: string;
  nameKey: string;
  label: string;
}

export interface ProgressSummary {
  subjectKey: string;
  grade: SchoolGrade | null;
  hasData: boolean;
  overallPercentage: number | null;
  strengths: AreaRef[];
  workOn: AreaRef[];
}

function toRef(area: MathematicsAreaProgress): AreaRef {
  return { areaKey: area.areaKey, nameKey: area.nameKey, label: area.label };
}

/**
 * 046-parent-progression-overview User Story 4: derives a plain school-report style summary for
 * one subject from its per-area progress. Pure and never stored (Constitution Principle VI).
 *
 * An area counts as "practised" when its tracked percentage is above zero — the area progress
 * carries no attempt count, and mastery is 0 only when nothing has been answered correctly. With
 * no practised area `hasData` is false and both lists are empty: results are never invented.
 */
export function deriveProgressSummary(
  areas: MathematicsAreaProgress[],
  grade: SchoolGrade | null,
  subjectKey = "mathematics",
): ProgressSummary {
  const tracked = areas.filter((a) => a.status === "tracked" && a.currentPercentage !== null);
  const practised = tracked.filter((a) => (a.currentPercentage ?? 0) > 0);

  if (practised.length === 0) {
    return { subjectKey, grade, hasData: false, overallPercentage: null, strengths: [], workOn: [] };
  }

  const overall = tracked.reduce((sum, a) => sum + (a.currentPercentage ?? 0), 0) / tracked.length;

  return {
    subjectKey,
    grade,
    hasData: true,
    overallPercentage: overall,
    strengths: tracked.filter((a) => (a.currentPercentage ?? 0) >= STRENGTH_THRESHOLD).map(toRef),
    workOn: practised.filter((a) => (a.currentPercentage ?? 0) < WORK_ON_THRESHOLD).map(toRef),
  };
}
