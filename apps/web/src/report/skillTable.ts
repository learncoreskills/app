import type { Competency } from "@learncoreskills/competency-model";
import type { CompetencyMastery } from "@learncoreskills/mastery-engine";

import { exercises } from "../domain/session/exerciseRegistry.js";

export interface SkillTableRow {
  competencyId: string;
  subjectLabel: string;
  skillLabel: string;
  grades: Array<{ grade: number; percentage: number | null }>;
}

/** Exported for reuse by TopicMasteryTags (019-per-topic-grade-progression). */
export function skillLabelFor(competencyId: string): string {
  const exercise = exercises.find((e) => e.competencies.some((c) => c.id === competencyId));
  if (!exercise) return competencyId;
  return exercise.competencyLabels?.[competencyId] ?? exercise.label;
}

/**
 * Derives one table row per attempted competency (016-advancement-report-table FR-002/FR-003) —
 * a competency with every grade tier still "not-started" produces no row. Reuses
 * `CompetencyMastery.grades` unchanged, only reshaping it (a "not-started" percentage becomes
 * `null`, spec FR-006) — no new mastery computation.
 */
export function deriveSkillTableRows(
  competencies: Competency[],
  mastery: CompetencyMastery[],
): SkillTableRow[] {
  const rows: SkillTableRow[] = [];

  for (const competency of competencies) {
    const competencyMastery = mastery.find((m) => m.competencyId === competency.id);
    if (competencyMastery === undefined) continue;

    const grades = competencyMastery.grades.map((gradeMastery) => ({
      grade: gradeMastery.grade,
      percentage: gradeMastery.percentage === "not-started" ? null : gradeMastery.percentage,
    }));

    const attempted = grades.some((grade) => grade.percentage !== null);
    if (!attempted) continue;

    rows.push({
      competencyId: competency.id,
      subjectLabel: "Mathematics",
      skillLabel: skillLabelFor(competency.id),
      grades,
    });
  }

  return rows;
}
