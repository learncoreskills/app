import type { Competency, Subject } from "./types.js";

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

export type ValidationError =
  | { kind: "duplicate-subject-id"; id: string }
  | { kind: "duplicate-competency-id"; id: string }
  | { kind: "unknown-subject-reference"; competencyId: string; subjectId: string }
  | { kind: "unknown-prerequisite-reference"; competencyId: string; prerequisiteId: string }
  | { kind: "invalid-grade-count"; competencyId: string; gradeCount: number }
  | { kind: "invalid-target-grade"; competencyId: string; targetGrade: Competency["targetGrade"] }
  | { kind: "prerequisite-cycle"; competencyIds: string[] }
  | { kind: "invalid-score-input-weight"; competencyId: string; inputId: string; weight: number }
  | { kind: "unknown-score-input-competency"; competencyId: string; inputId: string }
  | { kind: "unknown-score-input-activity"; competencyId: string; inputId: string };

/**
 * Returns the competency ids participating in one or more prerequisite cycles, or an empty
 * array if the prerequisiteIds graph over the given competencies is acyclic.
 */
export function detectPrerequisiteCycles(competencies: Competency[]): string[] {
  const byId = new Map(competencies.map((c) => [c.id, c]));
  const state = new Map<string, "visiting" | "done">();
  const cyclic = new Set<string>();

  function visit(id: string, path: string[]): void {
    const status = state.get(id);
    if (status === "done") return;
    if (status === "visiting") {
      const cycleStart = path.indexOf(id);
      for (const cycleId of path.slice(cycleStart)) cyclic.add(cycleId);
      return;
    }

    state.set(id, "visiting");
    const competency = byId.get(id);
    if (competency) {
      for (const prerequisiteId of competency.prerequisiteIds) {
        if (byId.has(prerequisiteId)) visit(prerequisiteId, [...path, id]);
      }
    }
    state.set(id, "done");
  }

  for (const competency of competencies) visit(competency.id, []);

  return [...cyclic];
}

/**
 * Convenience lookup: returns the Competency with the given id from the set, or undefined.
 * Never throws.
 */
export function findCompetency(
  competencies: Competency[],
  id: string,
): Competency | undefined {
  return competencies.find((c) => c.id === id);
}

/**
 * Validates a loaded set of subjects and competencies. Pure function: same input set always
 * yields the same result.
 */
export function validateCompetencyModel(
  subjects: Subject[],
  competencies: Competency[],
  knownActivityKeys: string[] = [],
): ValidationResult {
  const errors: ValidationError[] = [];

  const seenSubjectIds = new Set<string>();
  for (const subject of subjects) {
    if (seenSubjectIds.has(subject.id)) {
      errors.push({ kind: "duplicate-subject-id", id: subject.id });
    }
    seenSubjectIds.add(subject.id);
  }

  const seenCompetencyIds = new Set<string>();
  for (const competency of competencies) {
    if (seenCompetencyIds.has(competency.id)) {
      errors.push({ kind: "duplicate-competency-id", id: competency.id });
    }
    seenCompetencyIds.add(competency.id);
  }

  for (const competency of competencies) {
    if (!seenSubjectIds.has(competency.subjectId)) {
      errors.push({
        kind: "unknown-subject-reference",
        competencyId: competency.id,
        subjectId: competency.subjectId,
      });
    }

    if (!Number.isInteger(competency.gradeCount) || competency.gradeCount < 1) {
      errors.push({
        kind: "invalid-grade-count",
        competencyId: competency.id,
        gradeCount: competency.gradeCount,
      });
    }

    if (
      competency.targetGrade !== "P" &&
      competency.targetGrade !== "K" &&
      (!Number.isInteger(competency.targetGrade) ||
        competency.targetGrade < 1 ||
        competency.targetGrade > 6)
    ) {
      errors.push({
        kind: "invalid-target-grade",
        competencyId: competency.id,
        targetGrade: competency.targetGrade,
      });
    }

    for (const prerequisiteId of competency.prerequisiteIds) {
      if (!seenCompetencyIds.has(prerequisiteId)) {
        errors.push({
          kind: "unknown-prerequisite-reference",
          competencyId: competency.id,
          prerequisiteId,
        });
      }
    }

    for (const input of competency.scoreInputs ?? []) {
      if (input.weight !== undefined && !(input.weight > 0)) {
        errors.push({
          kind: "invalid-score-input-weight",
          competencyId: competency.id,
          inputId: input.id,
          weight: input.weight,
        });
      }

      if (input.kind === "competency" && findCompetency(competencies, input.id) === undefined) {
        errors.push({
          kind: "unknown-score-input-competency",
          competencyId: competency.id,
          inputId: input.id,
        });
      }

      if (input.kind === "activity" && !knownActivityKeys.includes(input.id)) {
        errors.push({
          kind: "unknown-score-input-activity",
          competencyId: competency.id,
          inputId: input.id,
        });
      }
    }
  }

  const cyclicIds = detectPrerequisiteCycles(competencies);
  if (cyclicIds.length > 0) {
    errors.push({ kind: "prerequisite-cycle", competencyIds: cyclicIds });
  }

  return { valid: errors.length === 0, errors };
}
