import type { MasterySignal, Plugin, Question } from "@learncoreskills/plugin-engine";

/** The activity interface version this framework build supports (072). Bumped on a breaking change. */
export const INTERFACE_VERSION = 1;

/** Which answer-format base an activity extends. */
export type QuestionFormat = "choice" | "numeric" | "scene";

/** "game" is a standalone page (`game.html`) instead of a question generator (`index.ts`). */
export type ActivityFormat = QuestionFormat | "game";

/** Defaults an activity declares (and a catalogue entry may override). */
export interface ActivityDefaults {
  /** 1-30. */
  questionCount?: number;
  /** Milliseconds per question, >= 0; 0 = untimed. */
  timeLimitMs?: number;
}

/** What a standalone game declares besides the fields every activity has. */
export interface GameSettings {
  /** Version of the messages it exchanges with the app. */
  protocol: number;
  /** Theme it is dressed in, with its variant. */
  world: string;
  variant?: string;
  languages: string[];
}

/** The parsed `activity.json`, the same for both kinds of activity. Titles and description are in `strings.<lang>.json`. */
export interface ActivityManifest {
  /** kebab-case, equals the folder name. */
  id: string;
  /** semver. */
  version: string;
  interfaceVersion: number;
  format: ActivityFormat;
  /** Catalogue level of its main skill, e.g. "G2"; absent while the activity is in no level. Its island is its folder. */
  grade?: string;
  /** Each must exist in the subject's competency pool (>= 1). */
  competencyIds: string[];
  /** Tiers within each competency's own 1..gradeCount scale (>= 1). */
  tiers: (number | "P")[];
  /** Optional: the exercise key when it differs from the id (kept for routes that predate the activity folder). */
  key?: string;
  /** Optional: share of the skill score this activity carries (default 1). */
  weight?: number;
  /** Optional: a short label per competency id, for activities that train several. */
  competencyLabels?: Record<string, string>;
  /** Emoji or art key. */
  icon: string;
  defaults?: ActivityDefaults;
  /** Shown to parents. */
  estimatedMinutes?: number;
  /** Only for the format "game". */
  game?: GameSettings;
  /** JSON Schema fragment describing the settings a catalogue entry may pass. */
  settings?: Record<string, unknown>;
}

/** Per-session overrides: catalogue entry override beats manifest default beats the base default (10). */
export interface SessionOptions {
  questionCount?: number;
  timeLimitMs?: number;
  settings?: unknown;
}

/** What `defineActivity` returns: a `Plugin` at runtime plus the manifest, strings and session helpers. */
export interface ActivityModule<Q extends Question = Question, A = unknown> extends Plugin<Q, A> {
  manifest: ActivityManifest;
  strings: { en: Record<string, string>; fr: Record<string, string> };
  generateQuestion(tier: number | "P", seed: number): Q;
  createSession(tier: number | "P", seed: number, opts?: SessionOptions): { grade: number | "P"; questions: Q[] };
  createMasterySignal(
    q: Q,
    correct: boolean,
    timeMs: number,
    timestamp: number,
    submitted: A | string,
    endReason?: "correct" | "wrong-answer" | "timeout",
  ): MasterySignal;
}
