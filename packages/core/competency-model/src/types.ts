/** The grouping a competency belongs to (e.g. "mathematics"). */
export interface Subject {
  /** Unique, permanent slug. Never reused for a different meaning. */
  id: string;
  /** Translation key resolved by the consuming app (e.g. react-i18next) — never a literal string. */
  nameKey: string;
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
  /** Target Grade: "P" (pre-school baseline, below Grade 1) or 1-5. */
  targetGrade: "P" | 1 | 2 | 3 | 4 | 5;
  /** Number of difficulty grades this competency exposes, owned per-competency (>= 1). */
  gradeCount: number;
  /**
   * Zero or more prerequisite Competency ids. Soft recommendation signal only — MUST NEVER be
   * treated as a hard gate by any consumer.
   */
  prerequisiteIds: string[];
}
