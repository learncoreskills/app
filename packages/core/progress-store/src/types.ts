/** One answered question, per child per subject — capped at the 50 most recent per
 *  (childId, subjectId) pair (data-model.md "answeredQuestions", FR-002). */
export interface AnsweredQuestionEntry {
  /** Primary key: `${childId}:${subjectId}:${timestamp}:${questionId}`. */
  id: string;
  childId: string;
  subjectId: string;
  competencyId: string;
  grade: number;
  questionId: string;
  correctAnswer: string | number;
  submittedAnswer: string | number;
  correct: boolean;
  timestamp: number;
  /** Milliseconds elapsed between the question becoming visible and its answer/timeout. */
  timeTakenMs?: number;
  /** The activity (`ExerciseDefinition.key`) answered in (054-per-activity-scores); absent on older entries. */
  activityKey?: string;
  /** Tries the child needed, when more than one (096). */
  attempts?: number;
  /** What helped, when something did (096). A right answer with help is saved with `correct: false`: it does not count as mastered. */
  help?: "hint" | "power";
  /** The kind of mistake, when the activity can tell (096). */
  misconception?: string;
}

/** One calendar month's score for a child+subject (data-model.md "monthlyScores", FR-004-FR-006). */
export interface MonthlyScore {
  /** Primary key: `${childId}:${subjectId}:${yearMonth}`. */
  id: string;
  childId: string;
  subjectId: string;
  /** `YYYY-MM`, device-local calendar month. */
  yearMonth: string;
  attemptsCount: number;
  correctCount: number;
  isFrozen: boolean;
  lastUpdatedAt: number;
}

/** The single `meta` store row tracking one-time localStorage migration (data-model.md "meta"). */
export interface MetaMigrationRow {
  /** `"localStorageMigration"` (original carry-over) or `"signalsV2Migration"` (063 re-import of every legacy mastery-signals log). */
  id: "localStorageMigration" | "signalsV2Migration";
  completedAt: number;
}
