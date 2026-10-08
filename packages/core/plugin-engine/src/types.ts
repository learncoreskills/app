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
  /** 051 (data only; the animated renderer is deferred): the change the bottom group went through
   *  before the child judges "same number?": spread out, squeezed in, one added, one removed. */
  transform?: "spread" | "squeeze" | "add" | "remove";
  /** 051 (data only): the change happened under a cover, so the child never saw it. */
  covered?: boolean;
}

/** One or two ten-frames with `filled` cells (0..20 total). */
export interface TenFrameScene extends SceneBase {
  type: "ten-frame";
  filled: number;
  emoji?: string;
  flashMs?: number;
  /** Counters hiding under a leaf: every cell after `filled` is covered by a leaf; `hidden` counters
   *  sit under it and show once the child has answered ("Hide the Counters"). */
  hidden?: number;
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
  /** `glyph` (051): an art key drawn instead of `emoji` (which stays as the plain-text fallback). */
  groups: { optionId: string; emoji: string; count: number; glyph?: string }[];
  /** 051: adds a "same" button; its answer is the literal string `same`. */
  allowSame?: boolean;
  /** 051: tapping toggles groups; a Done button submits the selected optionIds sorted and joined by `,`. */
  multi?: boolean;
  /** 051: after answering: `pairing` (default, line up + highlight extras), `align` (line up, no
   *  highlight), `none` (stay scattered). */
  reveal?: "pairing" | "align" | "none";
  /** 051: exemplar cards shown above the field (a glyph art key and/or emoji). */
  prompts?: { emoji?: string; glyph?: string }[];
  layoutSeed: number;
}

/**
 * An *answering* scene for "which counting is right?": one lily-pad path per option, each pad
 * showing the number said at that step (`numbers`, in display order). Tapping a path submits its
 * `optionId`; a frog then hops it — stumbling where the counting goes wrong.
 */
export interface CountPathScene extends SceneBase {
  type: "count-path";
  /** The object drawn on each pad (Touch Once); when set, a pad shows it with its number beneath. */
  emoji?: string;
  /**
   * `numbers[i]` is the number said at pad i; `null` = an object never touched (unlit, no number).
   * `noObject` lists pad indexes that show a said number but no object.
   */
  paths: { optionId: string; numbers: (number | null)[]; noObject?: number[] }[];
}

/** A shape, solid, vessel or character drawn by apps/web's shared art module (051). `art` is a
 *  language-neutral key (`shape:rect:wide`, `solid:cone`, `vessel:tall`, `char:bear`); never text. */
export type ArtKey = string;

/**
 * 051 *answering* scene (F1): move counters between zones (piles, plates, trays, bins...). Submits the
 * per-zone counts in zone order, `|`-joined (see `encodeBuildSet`).
 */
export interface BuildSetScene extends SceneBase {
  type: "build-set";
  variant: "give" | "take" | "combine" | "split" | "deal" | "pair" | "sort" | "pay" | "sentence";
  /** Object glyph (emoji), or per-item glyphs via `items`. */
  emoji: string;
  /** Initial placement of items. */
  items?: { id: string; glyph: string; zone: string }[];
  zones: {
    id: string;
    kind: "pile" | "plate" | "tray" | "bin" | "basket" | "hand" | "person";
    capacity?: number;
    /** i18n key. */
    label?: string;
  }[];
  /** Exact encoded answer, or a predicate (`sum`: total of zone counts, `eq`: a single count). */
  target?: string | { op: "sum" | "eq"; value: number };
  /** Running count visible (ladder knob). */
  showCount?: boolean;
  layoutSeed: number;
}

/** 051 *answering* scene (F2): place cards in ordered slots. Submits card ids in slot order (see `encodeSlotOrder`). */
export interface SlotOrderScene extends SceneBase {
  type: "slot-order";
  variant: "strip" | "track" | "pattern" | "sky" | "size";
  /** Some slots are pre-filled with `fixed` (a card id). */
  slots: { id: string; fixed?: string }[];
  cards: { id: string; glyph: string; /** i18n key. */ label?: string; size?: number }[];
  /** Slot-aligned card ids; several arrays when ties allow alternatives. */
  solution: string[] | string[][];
  background?: "week" | "routine" | "sky" | "street" | "track";
  layoutSeed: number;
}

/** 051 *answering* scene (F3): tap/trace/sort/match shapes drawn from the art module (see `encodeShapeBoard`). */
export interface ShapeBoardScene extends SceneBase {
  type: "shape-board";
  mode: "tap" | "sort" | "match" | "inset" | "trace" | "try" | "compose" | "hunt";
  pieces: { id: string; art: ArtKey; rotation?: number; x?: number; y?: number }[];
  parts?: { id: string; kind: "side" | "corner" | "curve" }[];
  /** `label` is an i18n key. */
  bins?: { id: string; label: string }[];
  solution: string[] | Record<string, string>;
  layoutSeed: number;
}

/** 051 *answering* scene (F4): a small grid with a token; answers a move list or painted cells (see `encodeGridMoves`). */
export interface GridMovesScene extends SceneBase {
  type: "grid-moves";
  mode: "move" | "route" | "paint" | "place";
  size: { cols: number; rows: number };
  start?: { cell: string; facing?: "U" | "D" | "L" | "R" };
  goal?: string | string[];
  obstacles?: string[];
  model?: Record<string, string>;
  tokens?: { id: string; glyph: string }[];
  layoutSeed: number;
}

/** 051 *answering* scene (F5): compare two drawn quantities; submits the option id (`a`/`b`/`same`). */
export interface MeasureCompareScene extends SceneBase {
  type: "measure-compare";
  kind: "length" | "capacity" | "weight" | "duration" | "tool";
  a: { id: string; art: ArtKey; value: number };
  b: { id: string; art: ArtKey; value: number };
  reveal: "align" | "pour" | "tip" | "race" | "apply";
  question: "more" | "less" | "longer" | "shorter" | "heavier" | "lighter" | "longer-time";
  allowSame?: boolean;
  correctId: string;
}

/**
 * A declarative visual scene a presentation MAY carry (049-activity-engine). Plain data only —
 * apps/web owns one animated renderer per `type` and falls back to the presentation's text form
 * for a type it doesn't know.
 */
export type Scene =
  | CountersScene
  | TenFrameScene
  | NumberLineScene
  | PickGroupScene
  | CountPathScene
  | BuildSetScene
  | SlotOrderScene
  | ShapeBoardScene
  | GridMovesScene
  | MeasureCompareScene;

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
  /** The activity (`ExerciseDefinition.key`) the question was answered in (054-per-activity-scores).
   *  Absent on answers recorded before that feature — those count for the competency's default activity. */
  activityKey?: string;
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
   *  simply lacks the capability, mirroring `toPrintable`. `lang` defaults to English; a plugin
   *  without French content may ignore it. */
  toPresentation?(question: TQuestion, lang?: "en" | "fr"): QuestionPresentationResult;
}
