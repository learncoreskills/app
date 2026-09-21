import type { Language } from "@learncoreskills/preferences";
import type { Competency } from "@learncoreskills/competency-model";
import { computeGradeMastery } from "@learncoreskills/mastery-engine";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import type { ExerciseDefinition } from "../session/exerciseRegistry.js";
import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "./skillsFrameworkSkills.js";
import {
  activitiesForRow,
  slugify,
  translateFrameworkBullet,
  uniqueSlugFor,
  type SyllabusRow,
} from "./subjectSyllabus.js";

export type PassStatus = "passed" | "not-yet";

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
  let passed = 0;
  const total = skills.length;
  const rows: SyllabusRow[] = skills.map((label, index) => {
    const frameworkSkillId = `mathematics.${tier}.${index}`;
    const competency = trackedByFrameworkId.get(frameworkSkillId);
    if (competency === undefined) {
      // someimprovements.md (#8): the row's exposed id is a human-readable slug (e.g.
      // "count-to-1000"), not the internal numeric frameworkSkillId — that internal id is only
      // ever used here, for the trackedByFrameworkId lookup, never as an activity-matching key for
      // an unbacked row (no exercise references it), so this is safe to swap.
      const id = uniqueSlugFor(label, takenSlugs);
      const activities = activitiesForRow(id, onSelectActivity, lang);
      return {
        id,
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
    const passStatus: PassStatus = isPassed(signals, competency) ? "passed" : "not-yet";
    if (passStatus === "passed") passed += 1;
    const activities = activitiesForRow(competency.id, onSelectActivity, lang);
    return {
      id: competency.id,
      label: translateFrameworkBullet(label, "mathematics", tier, lang),
      statusLabel: passStatus === "passed" ? "Passed" : "Not yet",
      statusIcon: passStatus === "passed" ? "✓" : "○",
      activities,
      allowRandom: activities.length > 1,
    };
  });

  return { rows, passedTotal: { passed, total } };
}
