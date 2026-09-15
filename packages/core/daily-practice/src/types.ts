/** One 10-question, single-grade block — reuses the session unit from 002-mental-addition-exercise. */
export interface DailySessionBlock {
  competencyId: string;
  /** 1..mastery.grades.length for the competency this block belongs to. */
  grade: number;
  questionCount: 10;
}

/** A child's daily practice plan: always exactly 5 blocks (50 questions total). */
export interface DailySession {
  blocks: DailySessionBlock[];
}

export interface GenerateDailySessionOptions {
  /** Parent/user-supplied override for the current grade. Must be an integer in 1..mastery.grades.length. */
  forcedGrade?: number;
}
