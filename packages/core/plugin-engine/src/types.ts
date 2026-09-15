/** A question a plugin generated. Opaque to the engine beyond its id. */
export interface Question {
  /** Unique within one generateQuestion call's lifetime (e.g. per session). */
  id: string;
}

/** A plugin's printable rendering of a Question. Opaque to the engine beyond the link-back id. */
export interface PrintableQuestion {
  /** The Question.id this printable form was derived from. */
  questionId: string;
}

/** The one shape every plugin's session output conforms to, regardless of which plugin produced it. */
export interface MasterySignal {
  /** References a Competency.id from @learncoreskills/competency-model. */
  competencyId: string;
  /** The grade (1..competency.gradeCount) the question was generated at. */
  grade: number;
  /** Result of validateAnswer. */
  correct: boolean;
  /** Time taken to answer, in milliseconds. */
  timeMs: number;
  /** Unix epoch milliseconds when the signal was recorded. */
  timestamp: number;
  /** The Question.id this signal is about. */
  questionId: string;
  /** How the question ended: 'correct' for correct answers, 'wrong-answer' for incorrect submissions, 'timeout' if time ran out (spec 018). */
  endReason?: "correct" | "wrong-answer" | "timeout";
}

/**
 * The one stable contract every exercise plugin implements. Generic over the plugin's own
 * question/answer shapes so each plugin can attach whatever fields it needs while still
 * satisfying this interface structurally.
 */
export interface Plugin<TQuestion extends Question = Question, TAnswer = unknown> {
  /** Unique across the registry. */
  id: string;
  /** Every id must reference a Competency.id that exists in the competency model. */
  competencyIds: string[];
  /**
   * MUST be deterministic: same (grade, seed) always returns a deep-equal TQuestion. MUST
   * reject/throw for a grade outside the trained competency's own 1..gradeCount scale — use
   * isValidGrade.
   */
  generateQuestion(grade: number, seed: number): TQuestion;
  /** MUST be deterministic: same (question, answer) always returns the same correctness result. */
  validateAnswer(question: TQuestion, answer: TAnswer): { correct: boolean };
  /** Optional — feeds the printable-worksheets feature. A plugin without it just doesn't support it. */
  toPrintable?(question: TQuestion): PrintableQuestion;
}
