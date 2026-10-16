import type { Language } from "@learncoreskills/preferences";
import type { Competency } from "@learncoreskills/competency-model";
import type { CompetencyMastery } from "@learncoreskills/mastery-engine";

import { syllabusSkillById } from "../domain/curriculum/syllabusSkills.js";
import { exercises } from "../domain/session/exerciseRegistry.js";
import { resolveContent } from "../i18n/contentStrings.js";

export interface SkillTableRow {
  competencyId: string;
  subjectLabel: string;
  skillLabel: string;
  grades: Array<{ grade: number; percentage: number | null }>;
}

/** Exported for reuse by TopicMasteryTags (019-per-topic-grade-progression).
 *  someimprovements.md #13: resolves the translated exercise/competency label via
 *  `resolveContent` (defaults to "en" so every existing non-UI caller keeps working unchanged). */
const SKILL_COMPETENCY_PREFIX = "math.skill.";

export function skillLabelFor(competencyId: string, lang: Language = "en"): string {
  const exercise = exercises.find((e) => e.competencies.some((c) => c.id === competencyId));
  if (!exercise) {
    // Syllabus skill competencies (`math.skill.g1-op-1`) have no exercise; their label is the skill title.
    const skill = competencyId.startsWith(SKILL_COMPETENCY_PREFIX)
      ? syllabusSkillById(competencyId.slice(SKILL_COMPETENCY_PREFIX.length))
      : undefined;
    return skill?.title[lang] ?? competencyId;
  }
  const englishLabel = exercise.competencyLabels?.[competencyId] ?? exercise.label;
  const key =
    exercise.competencyLabels?.[competencyId] !== undefined
      ? `exercise.${exercise.key}.competency.${competencyId}`
      : `exercise.${exercise.key}.label`;
  return resolveContent(key, lang, englishLabel);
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
  lang: Language = "en",
): SkillTableRow[] {
  const rows: SkillTableRow[] = [];
  const subjectLabel = resolveContent("subject.mathematics.name", lang, "Mathematics");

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
      subjectLabel,
      skillLabel: skillLabelFor(competency.id, lang),
      grades,
    });
  }

  return rows;
}
