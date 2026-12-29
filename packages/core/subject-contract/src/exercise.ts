import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal, SceneData } from "@learncoreskills/plugin-engine";

/** "P" is preschool. */
export type Grade = "P" | 1 | 2 | 3 | 4 | 5 | 6;

/** One selectable answer of a "choice" question. */
export interface QuestionOption {
  /** Stable within one question: it is the submitted answer when this option is chosen. */
  id: string;
  label: string;
  /** Optional decorative glyph (e.g. an arrow or "=") shown beside the label, aria-hidden. */
  icon?: string;
}

/**
 * How a question is displayed and answered: "equation" is a typed number, "choice" a small fixed set of tappable
 * options. Either may carry a declarative `scene` that is drawn in place of the text form.
 */
export type QuestionPresentation =
  | { kind: "equation"; equation: string; scene?: SceneData }
  | { kind: "choice"; prompt: string; options: QuestionOption[]; scene?: SceneData };

/** A question in the one shape the app displays, whatever the activity's own question looks like. */
export interface NormalizedQuestion {
  /** The activity's own question, handed back to `validateAnswer` and `createMasterySignal`. */
  raw: unknown;
  id: string;
  grade: Grade;
  presentation: QuestionPresentation;
  /** The same question in French; equals `presentation` for an activity without French content. */
  presentationFr?: QuestionPresentation;
  /** A number for an "equation", the right option's `id` for a "choice". */
  correctAnswer: number | string;
}

export interface NormalizedSession {
  grade: Grade;
  questions: NormalizedQuestion[];
}

/** A standalone game (spec 094): a self-contained HTML page run in a sandboxed frame instead of a question session. */
export interface GameInfo {
  /** Root-relative URL of the static game page. */
  src: string;
  /** Difficulty step the game starts at (1-based). */
  tier: number;
  questionCount: number;
  estimatedMinutes?: number;
  labels: { en: string; fr: string };
}

/** One activity as a subject offers it to the app. Everything but the two functions is known before its code is loaded. */
export interface ExerciseDefinition {
  /** Stable key used in addresses, saved stars and answers. */
  key: string;
  /** The English name. */
  label: string;
  /** The name in both languages. */
  labels?: { en: string; fr: string };
  /** One sentence for the child or the parent, when the activity has one. */
  description?: { en: string; fr: string };
  icon: string;
  /** The id of its `Plugin`. */
  pluginId: string;
  /** The primary competency: its `subjectId` says which subject the activity belongs to. */
  competency: Competency;
  /** Every competency its questions may target; always includes `competency`. */
  competencies: Competency[];
  /** A short label per competency id, for an activity that trains several. */
  competencyLabels?: Record<string, string>;
  /** Share of the skill score this activity carries (054). Only positive finite values count; default 1. */
  weight?: number;
  /** Present for a standalone game: the app then runs it instead of a question session. */
  game?: GameInfo;
  /** Throws until `SubjectModule.prepare` has loaded the activity. */
  createSession: (grade: Grade, seed: number) => NormalizedSession;
  createMasterySignal: (
    raw: unknown,
    correct: boolean,
    timeMs: number,
    timestamp: number,
    submittedAnswer: number | string,
    endReason?: "correct" | "wrong-answer" | "timeout",
  ) => MasterySignal;
}
