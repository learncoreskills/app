import type { Competency } from "@learncoreskills/competency-model";
import { computeGradeMastery } from "@learncoreskills/mastery-engine";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import type { ExerciseDefinition } from "../session/exerciseRegistry.js";
import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "./skillsFrameworkSkills.js";
import { activitiesForRow, type SyllabusRow } from "./subjectSyllabus.js";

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
): { rows: SyllabusRow[]; passedTotal: { passed: number; total: number } } {
  const trackedByFrameworkId = new Map(
    allCompetencies
      .filter((c) => c.frameworkSkillId !== undefined)
      .map((c) => [c.frameworkSkillId as string, c]),
  );
  const skills = skillsFrameworkSkillsByDomain["mathematics"]?.[tier] ?? [];

  let passed = 0;
  let total = 0;
  const rows: SyllabusRow[] = skills.map((label, index) => {
    const frameworkSkillId = `mathematics.${tier}.${index}`;
    const competency = trackedByFrameworkId.get(frameworkSkillId);
    if (competency === undefined) {
      const activities = activitiesForRow(frameworkSkillId, onSelectActivity);
      return {
        id: frameworkSkillId,
        label,
        statusLabel: "Reference",
        statusIcon: null,
        activities,
        allowRandom: activities.length > 1,
      };
    }

    total += 1;
    const passStatus: PassStatus = isPassed(signals, competency) ? "passed" : "not-yet";
    if (passStatus === "passed") passed += 1;
    const activities = activitiesForRow(competency.id, onSelectActivity);
    return {
      id: competency.id,
      label,
      statusLabel: passStatus === "passed" ? "Passed" : "Not yet",
      statusIcon: passStatus === "passed" ? "✓" : "○",
      activities,
      allowRandom: activities.length > 1,
    };
  });

  return { rows, passedTotal: { passed, total } };
}
