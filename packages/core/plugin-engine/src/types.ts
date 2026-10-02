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

/** Fields every scene type shares (049-activity-engine). */
export interface SceneBase {
  /** Shown next to the scene in place of a "choice" prompt (or under an "equation" scene), so the
   *  prompt itself can keep the full text form for apps that don't know this scene type. */
  caption?: string;
}

/** Groups of identical objects, drawn one by one (049-activity-engine). */
export interface CountersScene extends SceneBase {
  type: "counters";
  groups: { emoji: string; count: number }[];
  /** Drawn between consecutive groups. */
  operator?: "+" | "-" | "vs";
  /** Hide the objects after this many ms (subitizing: recognise, don't count). */
  flashMs?: number;
}

/** One or two ten-frames with `filled` cells (0..20 total). */
export interface TenFrameScene extends SceneBase {
  type: "ten-frame";
  filled: number;
  emoji?: string;
  flashMs?: number;
}

/** A number line from `min` to `max` (tick every `step`); `marked` values get hop arcs between
 *  them, `unknown` is drawn as "?". */
export interface NumberLineScene extends SceneBase {
  type: "number-line";
  min: number;
  max: number;
  step: number;
  marked: number[];
  unknown?: number;
}

/**
 * An *answering* scene for a "choice" question: every group's objects are scattered together in
 * one play field and the child answers by tapping an object (its group's `optionId` is submitted).
 * After answering, the objects line up group by group so the one-to-one comparison is visible.
 * `layoutSeed` makes the scatter stable for a given question.
 */
export interface PickGroupScene extends SceneBase {
  type: "pick-group";
  groups: { optionId: string; emoji: string; count: number }[];
  layoutSeed: number;
}

/**
 * An *answering* scene for "which counting is right?": one lily-pad path per option, each pad
 * showing the number said at that step (`numbers`, in display order). Tapping a path submits its
 * `optionId`; a frog then hops it — stumbling where the counting goes wrong.
 */
export interface CountPathScene extends SceneBase {
  type: "count-path";
  paths: { optionId: string; numbers: number[] }[];
}

/**
 * A declarative visual scene a presentation MAY carry (049-activity-engine). Plain data only —
 * apps/web owns one animated renderer per `type` and falls back to the presentation's text form
 * for a type it doesn't know.
 */
export type Scene = CountersScene | TenFrameScene | NumberLineScene | PickGroupScene | CountPathScene;

/** A plugin's on-screen rendering of a Question, plus the correct-answer value the engine needs
 *  for validation feedback display. Feeds apps/web's generic question-normalization step (026). */
export interface QuestionPresentationResult {
  presentation:
    | { kind: "equation"; equation: string; scene?: Scene }
    | { kind: "choice"; prompt: string; options: { id: string; label: string }[]; scene?: Scene };
  correctAnswer: number | string;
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
  /** The correct answer value for the question this signal is about (032-indexeddb-persistence). */
  correctAnswer: number | string;
  /** The value the child actually submitted (032-indexeddb-persistence). */
  submittedAnswer: number | string;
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
  /** Optional — feeds apps/web's generic question-normalization step (026). A plugin without it
   *  simply lacks the capability, mirroring `toPrintable`. */
  toPresentation?(question: TQuestion): QuestionPresentationResult;
}
