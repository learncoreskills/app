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
  /** Optional accessible name for the whole scene that includes the displayed values (e.g. both
   *  numbers of a compare). Absent = the presentation's text form is used, as before. */
  ariaLabel?: string;
}

/**
 * 051 (F6) touch-once tap mode, shared by `counters` and `count-path`. The child taps objects (or
 * stones) one at a time; each tap says its number (`tags: "numbers"`) and the last number glows
 * (`highlightLast`). The scene reports "done" once `target` taps are made, which unlocks the answer
 * controls. Absent = the scene renders exactly as before.
 */
export interface TapMode {
  tags: "numbers" | "none";
  /** The last tapped number stays highlighted (the number that tells "how many"). */
  highlightLast?: boolean;
  /** Taps required before the question can be answered (default: every tappable object / shown stone). */
  target?: number;
  /** counters: the first `hidden` objects sit under a cloth with a count badge; tapping starts after them. */
  hidden?: number;
  /** Tags count `up` from the start (default) or `down` from the total. */
  direction?: "up" | "down";
  /** counters: a tapped object leaves (fades with a strike) instead of getting a tag. */
  remove?: boolean;
  /** 079 F2 count-path: saying a number also speaks its word (en/fr) through the shared speak path. */
  speak?: boolean;
  /** 079 F2 count-path: indexes (into the shown stones) whose numeral stays blank until the stone is tapped (gaps to fill). */
  gaps?: number[];
  /** 079 F2 count-path: entry by keypad - the child presses the next number (0..max) instead of tapping the stone. */
  keypad?: { max: number };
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
  /** 051 (F6): touch-once tap mode (number tags, last number highlighted, cloth over `hidden` objects). */
  tap?: TapMode;
  /** 051 (F6): how the objects sit with `tap`: one `row` (default), `scatter`ed over a field (seeded by
   *  `layoutSeed`), or two `clusters`. */
  layout?: "row" | "scatter" | "clusters";
  layoutSeed?: number;
  /** 079 F4: with `flashMs`, a "show again" button lets the child see the flash once more (free replay). */
  replay?: boolean;
  /** 079 F4 (two groups): once the child has answered, line the groups up one-to-one with a line per pair; the unpaired extras glow. */
  pairing?: boolean;
  /** 079 F8: +1/-1 step mode - one button adds (`plus`) or takes away (`minus`) one object of the last group; then the answer unlocks. */
  step?: "plus" | "minus";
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
  /**
   * 051 (F6) *answering* build mode: the child taps empty cells to add counters (left to right, top
   * row first), taps an added counter to take it back, then presses Done. The submitted answer is the
   * number of counters ADDED beyond `prefilled` ("show 7" submits 7, "fill to 10" submits 10 - a).
   */
  tapFill?: { target: number; prefilled?: number };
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
  /**
   * 051 (F6) touch-once tap mode: ONE path (`paths[0]`) of stepping stones; the last `tap.target`
   * stones are tapped in order (each says its number), then a "?" stone is left for the answer
   * controls. `tap.direction: "down"` draws the countdown launch pad. Not an answering scene.
   */
  tap?: TapMode;
  /** 079 F2: `launch` draws the stones as a countdown launch pad (a rocket lifts off at the end); default `pond`. */
  theme?: "pond" | "launch";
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
  /** 079 F1: an Undo button takes back the last move. */
  undo?: boolean;
  /** 079 F1: items in a zone sit in rows of five, so six or more are countable at a glance. */
  rowsOfFive?: boolean;
  /** 079 F1: id of a zone whose starting items sit under a cloth with a count badge (a hidden pile). */
  cover?: string;
  layoutSeed: number;
}

/** 051 *answering* scene (F2): place cards in ordered slots. Submits card ids in slot order (see `encodeSlotOrder`). */
export interface SlotOrderScene extends SceneBase {
  type: "slot-order";
  variant: "strip" | "track" | "pattern" | "sky" | "size" | "chart";
  /** `chart` variant (071 number-chart): the slots wrap into a grid this many columns wide (a hundred-chart row is 10). */
  columns?: number;
  /** Some slots are pre-filled with `fixed` (a card id); `glyph` draws a slot (a sun, a house); `label` is an i18n key shown and spoken for it. */
  slots: { id: string; fixed?: string; glyph?: string; label?: string }[];
  /** `copies` offers the same card several times (a pattern token reused); `size` is a relative scale (about 1-6). */
  cards: { id: string; glyph: string; /** i18n key. */ label?: string; size?: number; copies?: number }[];
  /** Slot-aligned card ids; several arrays when ties allow alternatives. */
  solution: string[] | string[][];
  background?: "week" | "routine" | "sky" | "street" | "track";
  /** i18n keys of the hint a wrong answer earns: reversed, two neighbours swapped, anything else. */
  hints?: { reversed?: string; swapped?: string; wrong?: string };
  /** Specific misconceptions: an encoded wrong answer -> the i18n key of its hint (beats `hints`). */
  misses?: Record<string, string>;
  /** 079 F5: `instant` checks each card as it is placed; a wrong card bounces back to the tray with the hint. */
  check?: "instant";
  /** 079 F5: `house` draws each slot as a numbered house on a street. */
  skin?: "house";
  layoutSeed: number;
}

/** 051 *answering* scene (F3): tap/trace/sort/match shapes drawn from the art module (see `encodeShapeBoard`). */
export interface ShapeBoardScene extends SceneBase {
  type: "shape-board";
  /**
   * tap / hunt: tap pieces (or the `parts` of the one drawn piece); answer = tapped ids, sorted.
   * trace: tap the `parts` in order; answer = ids in tapped order.
   * sort / try: put each piece in a bin (try shows what the solid does first); answer = `id:bin` pairs, sorted.
   * match / inset: put a piece in a bin that is drawn as the shape it must fit; same answer.
   * compose: fill the bins (slots of a bigger shape) with pieces; answer = `slot:kind` pairs, where a
   * piece's kind is its id without trailing digits (`sq1`, `sq2` are both `sq`: interchangeable).
   */
  mode: "tap" | "sort" | "match" | "inset" | "trace" | "try" | "compose" | "hunt";
  /** `x`/`y` place a piece in a hunt scene (percent of the field); `label` (i18n key) names an object and is shown small under it; `size` is its edge in px (default 72); `tone` (0-4) picks its colour so colour never gives the answer away. */
  pieces: { id: string; art: ArtKey; rotation?: number; x?: number; y?: number; label?: string; size?: number; tone?: number }[];
  /** Tap/trace targets on the drawn shape (the first piece): sides, corners or the curve of a circle. */
  parts?: { id: string; kind: "side" | "corner" | "curve" }[];
  /** `label` is an i18n key. `art` draws the shape the bin stands for (a hole, a shelf); `x`/`y` place a compose slot in a grid of cells. */
  bins?: { id: string; label?: string; art?: ArtKey; tone?: number; x?: number; y?: number }[];
  solution: string[] | Record<string, string>;
  /** A single tap picks the one answer and submits it (tap/hunt with one right piece). */
  single?: boolean;
  /** Offer a "None" button (the right answer can be "no corners"). */
  allowNone?: boolean;
  /** i18n key of the hint a wrong answer earns; `misses` maps an exact wrong answer to a more specific one. */
  hints?: { wrong?: string };
  misses?: Record<string, string>;
  /** Part kind the child is asked for (tap/trace with `parts`); only used to name it for assistive technology. */
  ask?: "side" | "corner" | "curve";
  background?: "room" | "kitchen" | "playground" | "street" | "paper";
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
  /** Target tiles to copy (`place` with several tokens: cell -> token id). */
  model?: Record<string, string>;
  /** Palette (`place`) or the walker (`move`/`route`, the first token); `glyph` is an art key. */
  tokens?: { id: string; glyph: string }[];
  /** Arrow buttons offered, in this order (default all four): a horizontal-only level offers `L`/`R`. */
  pad?: ("U" | "D" | "L" | "R")[];
  /** Pad wording: `dir` = Up/Down/Left/Right, `fwd` = Up/Down/Back/Forward (right is forward). */
  words?: "dir" | "fwd";
  /** Drawings standing on cells: cell -> art key (a box to put the cat by, a star at the goal). */
  marks?: Record<string, ArtKey>;
  /** Do not draw the goal (the child follows spoken directions instead of steering to a star). */
  hideGoal?: boolean;
  /** Most moves the child may line up. */
  maxMoves?: number;
  /** i18n key of the hint a wrong answer earns; `misses` maps an exact wrong answer to a more specific one. */
  hints?: { wrong?: string };
  misses?: Record<string, string>;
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
 * 072 scene (clock): an analogue clock face. `show` is display only (hands at `hour`:`minute`, the hour hand
 * sitting between numbers once the minutes pass 0). `set` is an *answering* scene: the child moves the hand(s)
 * named by `editable` (default both) and presses Done; a hand not in `editable` stays fixed at `hour`/`minute`
 * and an editable hand starts at 12 / 0. Submits `H:MM` (see `encodeClockTime`).
 */
export interface ClockFaceScene extends SceneBase {
  type: "clock-face";
  /** 1-12. */
  hour: number;
  /** 0-59. */
  minute: number;
  mode: "show" | "set";
  editable?: "hour" | "minute" | "both";
  layoutSeed: number;
}

/**
 * 072 *answering* scene (hundred-chart style grid of `from`..`to`, `columns` wide, default 10).
 * patch: the `blanks` are empty cells; drag/tap the loose `tiles` into them; submits the placed numbers in
 *   `blanks` order (see `encodeSlotOrder`, `_` = not filled).
 * slide: a token starts on `start`; move it with the +/- `steps` buttons (default `[10]`) or tap a cell; the
 *   answer is the number of the cell it ends on.
 * paint: tap cells to paint / unpaint; the answer is the painted numbers (see `encodeIdSet`), right when equal to `solution`.
 */
export interface NumberChartScene extends SceneBase {
  type: "number-chart";
  from: number;
  to: number;
  columns?: number;
  mode: "patch" | "slide" | "paint";
  blanks?: number[];
  tiles?: number[];
  start?: number;
  steps?: (1 | 10)[];
  solution?: number[];
  layoutSeed: number;
}

/**
 * A declarative visual scene a presentation MAY carry (049-activity-engine). Plain data only. The
 * union is open (079): the app knows only the generic scene types below (CountersScene ... NumberChartScene);
 * a subject declares and registers its own (mathematics: number-line, numeral-trace, ordinal-queue,
 * numeral-compare). apps/web falls back to the presentation text form for a type with no renderer.
 */
export type Scene = SceneBase & { type: string };

/**
 * 099 US5 *answering* scene: the device reads `say` in the sea's language and the child taps one option. With no voice
 * for that language the words are shown instead, so the game stays playable. Submits the option's id.
 */
export interface ListenScene extends SceneBase {
  type: "listen";
  say: string;
  /** The language of the sea, whatever the interface language is. */
  lang: "en" | "fr";
  options: { id: string; label: string; emoji?: string }[];
}

/** The generic scene shapes the app itself renders. */
export type GenericScene =
  | CountersScene
  | TenFrameScene
  | PickGroupScene
  | CountPathScene
  | BuildSetScene
  | SlotOrderScene
  | ShapeBoardScene
  | GridMovesScene
  | MeasureCompareScene
  | ClockFaceScene
  | NumberChartScene
  | ListenScene;

/** A scene as carried by a presentation: a generic scene (checked against its own shape) or any subject's open scene. */
export type SceneData = GenericScene | Scene;

/** A plugin's on-screen rendering of a Question, plus the correct-answer value the engine needs
 *  for validation feedback display. Feeds apps/web's generic question-normalization step (026). */
export interface QuestionPresentationResult {
  presentation:
    | { kind: "equation"; equation: string; scene?: SceneData }
    | { kind: "choice"; prompt: string; options: { id: string; label: string; icon?: string }[]; scene?: SceneData };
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
  /** Tries the child needed, when more than one (096). */
  attempts?: number;
  /** What helped, when something did (096). A right answer with help is saved with `correct: false`: it does not count as mastered. */
  help?: "hint" | "power";
  /** The kind of mistake, when the activity can tell (096). */
  misconception?: string;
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
