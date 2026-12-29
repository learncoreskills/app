import type { Language } from "@learncoreskills/preferences";
import type { Competency } from "@learncoreskills/competency-model";
import type { SchoolGrade } from "@learncoreskills/profiles";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { rowPercentage } from "../domain/curriculum/progress.js";
import { GRADE_TIER } from "../domain/curriculum/subjectSyllabus.js";
import { buildMathematicsSyllabusGrade } from "../domain/curriculum/syllabus.js";
import { mathTopicLabel, mathTopics } from "../domain/curriculum/topics.js";

export interface ReportActivityNode {
  key: string;
  label: string;
  /** Null when the activity has not been played yet. */
  percentage: number | null;
}

export interface ReportSkillNode {
  id: string;
  label: string;
  percentage: number;
  activities: ReportActivityNode[];
}

export interface ReportTopicNode {
  id: string;
  label: string;
  percentage: number;
  skills: ReportSkillNode[];
}

export interface ReportTree {
  /** Average over every tracked skill, or null when there is none. */
  percentage: number | null;
  topics: ReportTopicNode[];
}

const average = (values: number[]): number =>
  values.length === 0 ? 0 : values.reduce((sum, v) => sum + v, 0) / values.length;

/**
 * Subject → topic → skill → activity percentages for the parent's progress report. Built from the
 * same syllabus rows the child's syllabus pages show, so every number matches them. Only tracked
 * skills (those with activities scored by the app) appear: reference-only syllabus lines have
 * nothing to score. Scope is the child's grade, or every grade while it is unknown. Pure.
 */
export function deriveReportTree(
  signals: MasterySignal[],
  competencies: Competency[],
  grade: SchoolGrade | null,
  lang: Language,
): ReportTree {
  const tiers = grade === null ? Object.values(GRADE_TIER) : [GRADE_TIER[grade]];
  const skillsByTopic = new Map<string, ReportSkillNode[]>();

  for (const tier of tiers) {
    const { rows } = buildMathematicsSyllabusGrade(signals, competencies, tier, () => {}, lang);
    for (const row of rows) {
      if (row.statusLabel === "Reference" || row.topic === undefined) continue;
      const skill: ReportSkillNode = {
        id: row.id,
        label: row.title ?? row.label,
        percentage: rowPercentage(row),
        activities: row.activities.map((a) => ({
          key: a.key,
          label: a.label,
          percentage: a.score === undefined ? null : (a.score.percentage ?? (a.score.total === 0 ? null : (a.score.correct / a.score.total) * 100)),
        })),
      };
      skillsByTopic.set(row.topic, [...(skillsByTopic.get(row.topic) ?? []), skill]);
    }
  }

  const topics = mathTopics().filter((t) => skillsByTopic.has(t.id)).map((t) => {
    const skills = skillsByTopic.get(t.id) ?? [];
    return { id: t.id, label: mathTopicLabel(t.id, lang), percentage: average(skills.map((s) => s.percentage)), skills };
  });
  const all = topics.flatMap((t) => t.skills);
  return { percentage: all.length === 0 ? null : average(all.map((s) => s.percentage)), topics };
}
