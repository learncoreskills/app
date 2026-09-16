import type { Competency } from "@learncoreskills/competency-model";
import { computeGradeMastery } from "@learncoreskills/mastery-engine";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import type { ExerciseDefinition } from "./exercises.js";
import { skillLabelFor } from "./report/skillTable.js";
import { activitiesForRow, type SyllabusRow } from "./subjectSyllabus.js";

export type PassStatus = "passed" | "not-yet";

export interface SyllabusEntry {
  competency: Competency;
  passStatus: PassStatus;
}

export interface SyllabusGrade {
  grade: "P" | 1 | 2 | 3 | 4 | 5;
  entries: SyllabusEntry[];
}

/**
 * "Passed" iff computeGradeMastery reports mastered at ANY of the competency's internal grades
 * (1..gradeCount) — not just at deriveTopicGrade's *next* grade. deriveTopicGrade advances the
 * internal grade the moment mastery is reached at the current one (that's its purpose: picking
 * the grade for the *next* session), so checking mastery only at its returned grade would find
 * zero signals there and misreport a just-graduated competency as "not-yet". A competency mastered
 * at any internal tier has genuinely met the bar, regardless of which tier practice has since
 * moved on to.
 */
function isPassed(signals: MasterySignal[], competency: Competency): boolean {
  return Array.from({ length: competency.gradeCount }, (_, i) => i + 1).some(
    (internalGrade) => computeGradeMastery(signals, competency.id, internalGrade).mastered,
  );
}

/**
 * Projects every competency whose `targetGrade` matches `grade` into a syllabus listing with a
 * live Passed/Not-yet status (024-syllabus-competency-score FR-001/FR-010) — pure, no hardcoded
 * per-grade list.
 */
export function buildSyllabusGrade(
  signals: MasterySignal[],
  allCompetencies: Competency[],
  grade: "P" | 1 | 2 | 3 | 4 | 5,
): SyllabusGrade {
  const entries: SyllabusEntry[] = allCompetencies
    .filter((competency) => competency.targetGrade === grade)
    .map((competency) => ({
      competency,
      passStatus: isPassed(signals, competency) ? "passed" : "not-yet",
    }));

  return { grade, entries };
}

/**
 * Projects Mathematics's `SyllabusEntry[]` into the shared `SyllabusRow[]` shape `SyllabusView`
 * renders (025-subject-syllabus-pages) — same activity-lookup pattern as the reference-domain
 * path (`activitiesForRow`), so both sources feed identical row markup.
 */
export function toSyllabusRows(
  entries: SyllabusEntry[],
  onSelectActivity: (exercise: ExerciseDefinition) => void,
): SyllabusRow[] {
  return entries.map(({ competency, passStatus }) => {
    const activities = activitiesForRow(competency.id, onSelectActivity);
    return {
      id: competency.id,
      label: skillLabelFor(competency.id),
      statusLabel: passStatus === "passed" ? "Passed" : "Not yet",
      statusIcon: passStatus === "passed" ? "✓" : "○",
      activities,
      allowRandom: activities.length > 1,
    };
  });
}
