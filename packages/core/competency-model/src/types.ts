/** The grouping a competency belongs to (e.g. "mathematics"). */
export interface Subject {
  /** Unique, permanent slug. Never reused for a different meaning. */
  id: string;
  /** Translation key resolved by the consuming app (e.g. react-i18next) — never a literal string. */
  nameKey: string;
}

/**
 * One input feeding a Competency Grade Score (024-syllabus-competency-score FR-006/FR-007):
 * either an activity's own attempt-based score, or a prerequisite competency's own recursively
 * computed score. `weight` is a relative weight (> 0); omitted means an equal share among all of
 * the competency's configured inputs.
 */
export interface CompetencyScoreInput {
  kind: "activity" | "competency";
  /** ExerciseDefinition.key when kind is "activity"; another Competency.id when "competency". */
  id: string;
  weight?: number;
}

/** The atomic unit of knowledge/skill the mastery system tracks per child. */
export interface Competency {
  /** Unique, permanent, human-readable slug (e.g. "math.addition.mental"). */
  id: string;
  /** Translation key for the display name — never a literal string. */
  nameKey: string;
  /** Translation key for the description — never a literal string. */
  descriptionKey: string;
  /** References exactly one Subject.id. */
  subjectId: string;
  /** Target Grade: "P" (pre-school baseline, legacy tier), "K" (kindergarten) or 1-6 (G6 is the non-gating bridge). */
  targetGrade: "P" | "K" | 1 | 2 | 3 | 4 | 5 | 6;
  /** Number of difficulty grades this competency exposes, owned per-competency (>= 1). */
  gradeCount: number;
  /**
   * Zero or more prerequisite Competency ids. Soft recommendation signal only — MUST NEVER be
   * treated as a hard gate by any consumer.
   */
  prerequisiteIds: string[];
  /**
   * The `skillsFrameworkSkillsByDomain[domainKey][tier][index]` bullet this competency represents,
   * as `` `${domainKey}.${tier}.${index}` `` (025-subject-syllabus-pages amendment, FR-004/SC-002
   * parity for Mathematics). Omitted means this competency has no single matching framework bullet
   * (rare — every current Mathematics competency has one, some by best-effort match where the
   * framework only describes the skill at a coarser grain).
   */
  frameworkSkillId?: string;
  /**
   * The activities and/or prerequisite competencies that feed this competency's Competency Grade
   * Score (024-syllabus-competency-score FR-006/FR-007). Omitted/empty means no evaluable score
   * ("not-evaluable" — never invented, never an error).
   */
  scoreInputs?: CompetencyScoreInput[];
}
