export interface ChildProfile {
  id: string;
  alias: string;
  createdAt: number;
  /**
   * The grade (G1-G5, stored as 1-5) the child is currently in, "P" for the pre-school baseline
   * tier (017-baseline-mastery-tracking), or null if not yet set by a parent
   * (012-progression-radar-chart). Optional — a profile created before this field existed has no
   * `currentGrade` key in storage at all; callers that care about the distinction between "not
   * set" and "predates this field" should read `currentGrade ?? null`, which treats both the same
   * way (never an error, never a fabricated value).
   */
  currentGrade?: "P" | 1 | 2 | 3 | 4 | 5 | null;
  /**
   * Year of birth (044-birth-year-grade). When set, the school grade is derived from it on demand
   * (`deriveSchoolGrade`) and `currentGrade` is ignored; when absent, `currentGrade` remains the
   * legacy fallback (`resolveSchoolGrade`).
   */
  birthYear?: number | null;
  /** The picture (an emoji) the child picked for their profile; when absent a default is derived from `id`. */
  avatar?: string | null;
}

export type SchoolGrade = "P" | 1 | 2 | 3 | 4 | 5;

export interface ProfilesState {
  children: ChildProfile[];
  activeChildId: string | null;
}

/** The subset of the DOM Storage API this package needs. window.localStorage satisfies it as-is. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
