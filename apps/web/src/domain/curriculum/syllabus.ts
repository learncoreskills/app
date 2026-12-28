import type { Language } from "@learncoreskills/preferences";
import type { Competency } from "@learncoreskills/competency-model";
import { computeSkillScore } from "@learncoreskills/mastery-engine";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import type { ExerciseDefinition } from "../session/exerciseRegistry.js";
import { FIRST_SUBJECT_ID } from "../session/subjectDirectory.js";
import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "./skillsFrameworkSkills.js";
import { mathTitleForBullet } from "./skillsFrameworkTitles.js";
import { mergeSkillGroupRows } from "./skillGroups.js";
import { mathTopicIdForBullet } from "./topics.js";
import { hasDetailedSyllabus, primarySkillForActivity, syllabusSkillsForTier } from "./syllabusSkills.js";
import { skillUrlSlug } from "./subjectPaths.js";
import {
  activitiesForRow,
  activitiesForSkill,
  activityScoresForSkill,
  activityScoresForRow,
  slugify,
  translateFrameworkBullet,
  uniqueSlugFor,
  type SyllabusRow,
} from "./subjectSyllabus.js";

/**
 * 057: the level's rows from the detailed syllabus — one row per skill, in dataset order (topic,
 * then order): title, description and the non-gating label. A skill's progress and activity list
 * arrive with Phases 4-5 (T026+, T031+), so a row is a "Reference" row until then. The row id is
 * the skill's URL slug (`g3-op-1-add-within-1000`). Used whenever the loaded subject carries the
 * dataset; a module without it falls back to the legacy bullet view below (one release).
 */
function buildDetailedSyllabusGrade(
  signals: MasterySignal[],
  allCompetencies: Competency[],
  tier: SkillsFrameworkTier,
  onSelectActivity: (exercise: ExerciseDefinition) => void,
  lang: Language,
  subjectId?: string,
): { rows: SyllabusRow[]; passedTotal: { passed: number; total: number } } {
  const rows: SyllabusRow[] = syllabusSkillsForTier(tier, subjectId).map((skill) => {
    const scoring = { signals, competencies: allCompetencies };
    const activities = activitiesForSkill(skill.builtExerciseKeys, onSelectActivity, lang, scoring).map((activity) => {
      const link = skill.activities.find((l) => l.status === "built" && l.exerciseKey === activity.key);
      const home = link?.role === "reuse" ? primarySkillForActivity(link.slug, subjectId) : undefined;
      return {
        ...activity,
        ...(home !== undefined && home.id !== skill.id ? { alsoIn: home.title[lang] } : {}),
        ...(link?.decision === "TWEAK" || link?.decision === "REDESIGN" ? { decision: link.decision } : {}),
      };
    });
    const plannedActivities = skill.activities
      .filter((l) => l.status === "planned")
      .map((l) => ({ slug: l.slug, idea: l.idea?.[lang] ?? l.idea?.en ?? "" }));
    // A skill with built activities is tracked: "Not yet" until its weighted score passes. One with
    // none stays a "Reference" row (no status, only swells the total).
    const activityScores = activityScoresForSkill(skill.builtExerciseKeys, signals, allCompetencies);
    const tracked = activities.length > 0;
    const skillScore = computeSkillScore(activityScores);
    const passed = skillScore?.status === "passed";
    const score = skillScore !== undefined
      ? {
          correct: activityScores.reduce((n, a) => n + (a.score?.correct ?? 0), 0),
          total: activityScores.reduce((n, a) => n + (a.score?.total ?? 0), 0),
          percentage: skillScore.percentage,
        }
      : undefined;
    return {
      id: skillUrlSlug(skill),
      skillId: skill.id,
      topic: skill.topic,
      title: skill.title[lang],
      label: skill.description[lang],
      ...(skill.label !== undefined ? { skillLabel: skill.label } : {}),
      ...(!tracked ? { noActivitiesYet: true as const } : {}),
      statusLabel: !tracked ? "Reference" : passed ? "Passed" : "Not yet",
      statusIcon: !tracked ? null : passed ? "✓" : "○",
      ...(score !== undefined ? { score } : {}),
      activities,
      plannedActivities,
      allowRandom: activities.length > 1,
    };
  });
  return { rows, passedTotal: { passed: rows.filter((r) => r.statusLabel === "Passed").length, total: rows.length } };
}

/** A subject's rows at `tier`; empty until it has loaded, or when it has no detailed syllabus (096, W4). */
export function buildSyllabusGrade(
  signals: MasterySignal[],
  allCompetencies: Competency[],
  tier: SkillsFrameworkTier,
  onSelectActivity: (exercise: ExerciseDefinition) => void,
  lang: Language,
  subjectId: string,
): { rows: SyllabusRow[]; passedTotal: { passed: number; total: number } } {
  return subjectId === FIRST_SUBJECT_ID
    ? buildMathematicsSyllabusGrade(signals, allCompetencies, tier, onSelectActivity, lang)
    : buildDetailedSyllabusGrade(signals, allCompetencies, tier, onSelectActivity, lang, subjectId);
}

export type PassStatus = "passed" | "not-yet";

function titleField(label: string, tier: SkillsFrameworkTier, lang: Language): { title?: string } {
  const title = mathTitleForBullet(label, tier, lang);
  return title !== undefined ? { title } : {};
}

/**
 * Every syllabus row for Mathematics at `tier`, merging the full curriculum-framework reference
 * list (for item-count parity with every other subject, 025-subject-syllabus-pages amendment
 * FR-004/SC-002 — this is what makes Grade 2 and the rest of Grade 4 reappear) with real
 * tracked-competency status/chips wherever a competency's `frameworkSkillId` names that grade's
 * bullet. A framework bullet with no matching tracked competency renders as a "Reference" row,
 * identical in kind to a non-Mathematics row — never a fabricated Passed/Not-yet status (spec
 * FR-013). Row `label` is always the full framework bullet text, matching every other subject.
 */
export function buildMathematicsSyllabusGrade(
  signals: MasterySignal[],
  allCompetencies: Competency[],
  tier: SkillsFrameworkTier,
  onSelectActivity: (exercise: ExerciseDefinition) => void,
  lang: Language = "en",
): { rows: SyllabusRow[]; passedTotal: { passed: number; total: number } } {
  if (hasDetailedSyllabus()) return buildDetailedSyllabusGrade(signals, allCompetencies, tier, onSelectActivity, lang);
  const trackedByFrameworkId = new Map(
    allCompetencies
      .filter((c) => c.frameworkSkillId !== undefined)
      .map((c) => [c.frameworkSkillId as string, c]),
  );
  const skills = skillsFrameworkSkillsByDomain["mathematics"]?.[tier] ?? [];
  const takenSlugs = new Set<string>();

  // someimprovements.md (#11): `total` counts every syllabus entry in this grade (each
  // `skills` framework bullet — Reference rows included), not only the subset backed by a
  // tracked Competency (activity coverage lags the full syllabus, so that undercounted total).
  // `passed` still only ever credits a row with a real, tracked Passed status — a Reference row
  // never contributes to either side of the ratio beyond swelling the denominator, since it has
  // no status to pass (FR-013).
  const bulletRows: SyllabusRow[] = skills.map((label, index) => {
    const frameworkSkillId = `mathematics.${tier}.${index}`;
    const competency = trackedByFrameworkId.get(frameworkSkillId);
    const topicId = mathTopicIdForBullet(tier, index);
    const topic = topicId !== undefined ? { topic: topicId } : {};
    if (competency === undefined) {
      // someimprovements.md (#8): the row's exposed id is a human-readable slug (e.g.
      // "count-to-1000"), not the internal numeric frameworkSkillId — that internal id is only
      // ever used here, for the trackedByFrameworkId lookup, never as an activity-matching key for
      // an unbacked row (no exercise references it), so this is safe to swap.
      const id = uniqueSlugFor(label, takenSlugs);
      const activities = activitiesForRow(id, onSelectActivity, lang, {
        statusLabel: "Reference",
        statusIcon: null,
      });
      return {
        id,
        ...topic,
        ...titleField(label, tier, lang),
        label: translateFrameworkBullet(label, "mathematics", tier, lang),
        statusLabel: "Reference",
        statusIcon: null,
        activities,
        allowRandom: activities.length > 1,
      };
    }

    // A tracked competency's own id (e.g. "math.number-sense.skip-counting") is already
    // human-readable — reserve its slug too so a later unbacked row in this grade can't collide
    // with it (both end up in the same /subjects/:id/:slug.html path space).
    takenSlugs.add(slugify(competency.id.split(".").pop() ?? competency.id));
    // 054: the row's score is the weighted average of its activities' own scores.
    const activityScores = activityScoresForRow(competency.id, signals, competency);
    const skill = computeSkillScore(activityScores);
    const passStatus: PassStatus = skill?.status === "passed" ? "passed" : "not-yet";
    const statusLabel: SyllabusRow["statusLabel"] = passStatus === "passed" ? "Passed" : "Not yet";
    const statusIcon: SyllabusRow["statusIcon"] = passStatus === "passed" ? "✓" : "○";
    const score =
      skill !== undefined
        ? {
            correct: activityScores.reduce((n, a) => n + (a.score?.correct ?? 0), 0),
            total: activityScores.reduce((n, a) => n + (a.score?.total ?? 0), 0),
            percentage: skill.percentage,
          }
        : undefined;
    const activities = activitiesForRow(competency.id, onSelectActivity, lang, {
      statusLabel,
      statusIcon,
      ...(score !== undefined ? { score } : {}),
    }, { signals, competency });
    return {
      id: competency.id,
      ...topic,
      ...titleField(label, tier, lang),
      label: translateFrameworkBullet(label, "mathematics", tier, lang),
      statusLabel,
      statusIcon,
      ...(score !== undefined ? { score } : {}),
      activities,
      allowRandom: activities.length > 1,
    };
  });

  // Merged skills (skillGroups.ts) collapse several bullets into one row; counts follow the rows.
  const rows = mergeSkillGroupRows(bulletRows, tier, lang);
  const passed = rows.filter((r) => r.statusLabel === "Passed").length;
  return { rows, passedTotal: { passed, total: rows.length } };
}
