import type { Subject } from "@learncoreskills/competency-model";

import { allSubjects, subjectLabels } from "./curriculum.js";
import { exercises, type ExerciseDefinition } from "../session/exerciseRegistry.js";
import { skillsFrameworkDomains, type SkillsFrameworkDomain } from "./skillsFramework.js";
import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "./skillsFrameworkSkills.js";

/**
 * What `/subjects/:id` resolves `subjectId` to (025-subject-syllabus-pages FR-001): a real,
 * mastery-tracked `Subject` (today, only Mathematics) takes precedence over a reference-only
 * `skillsFrameworkDomains` entry, keeping the two data sources — and the constitution's
 * illustrative-only exception for non-Mathematics domains — distinct in code rather than blurred
 * together (research.md §2).
 */
export type SubjectPageSource =
  | { kind: "tracked"; subject: Subject }
  | { kind: "reference"; domain: SkillsFrameworkDomain }
  | { kind: "not-found" };

export function resolveSubjectPage(subjectId: string): SubjectPageSource {
  const subject = allSubjects.find((s) => s.id === subjectId);
  if (subject !== undefined) return { kind: "tracked", subject };

  const domain = skillsFrameworkDomains.find((d) => d.domainKey === subjectId);
  if (domain !== undefined) return { kind: "reference", domain };

  return { kind: "not-found" };
}

/**
 * Single label source for both `SubjectsList.tsx` and `AppNav.tsx`'s `useCurrentPage()`
 * (research.md §1): the real `subjectLabels` map first, falling back to
 * `skillsFrameworkDomains` for the 19 non-Mathematics domains it doesn't cover.
 */
export function subjectLabelFor(subjectId: string): string {
  return (
    subjectLabels[subjectId] ??
    skillsFrameworkDomains.find((d) => d.domainKey === subjectId)?.label ??
    subjectId
  );
}

export interface SyllabusRowActivity {
  key: string;
  icon: string;
  label: string;
  onSelect: () => void;
}

export interface SyllabusRow {
  id: string;
  label: string;
  statusLabel: "Passed" | "Not yet" | "Reference";
  statusIcon: "✓" | "○" | null;
  activities: SyllabusRowActivity[];
  allowRandom: boolean;
}

/** Grade tier <-> internal `Grade` mapping shared by `SubjectPracticePage.tsx` and `SyllabusView.tsx`. */
export const GRADE_TIER: Record<"P" | 1 | 2 | 3 | 4 | 5, SkillsFrameworkTier> = {
  P: "P",
  1: "G1",
  2: "G2",
  3: "G3",
  4: "G4",
  5: "G5",
};

/**
 * Every activity already configured to match `rowId` (same `exercises.some(e =>
 * e.competencies…)`-style lookup Mathematics's syllabus already uses) — reused verbatim for
 * reference rows so a future activity referencing a reference-item id is picked up automatically,
 * rather than being hardcoded to always return `[]` (spec Edge Cases).
 */
export function activitiesForRow(
  rowId: string,
  onSelect: (exercise: ExerciseDefinition) => void,
): SyllabusRowActivity[] {
  return exercises
    .filter((exercise) => exercise.competencies.some((c) => c.id === rowId))
    .map((exercise) => ({
      key: exercise.key,
      icon: exercise.icon,
      label: exercise.competencyLabels?.[rowId] ?? exercise.label,
      onSelect: () => onSelect(exercise),
    }));
}

/**
 * Builds the static, always-"Coming soon"-today syllabus rows for one non-Mathematics
 * domain/tier, sourced verbatim from `skillsFrameworkSkillsByDomain` (FR-003, FR-004, FR-014) —
 * the same array the parent page's reference used to render, so counts and wording match by
 * construction. No exercise references a non-Mathematics id today, so `activities` is always `[]`,
 * but the lookup itself isn't hardcoded to assume that (spec Edge Cases).
 */
export function buildReferenceSyllabusGrade(domainKey: string, tier: SkillsFrameworkTier): SyllabusRow[] {
  const skills = skillsFrameworkSkillsByDomain[domainKey]?.[tier] ?? [];
  return skills.map((label, index) => {
    const id = `${domainKey}.${tier}.${index}`;
    const activities = activitiesForRow(id, () => {});
    return {
      id,
      label,
      statusLabel: "Reference",
      statusIcon: null,
      activities,
      allowRandom: activities.length > 1,
    };
  });
}
