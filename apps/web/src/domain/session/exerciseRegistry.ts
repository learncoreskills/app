import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal, SceneData } from "@learncoreskills/plugin-engine";

import { getLoadedSubjectModule, subscribeToSubjectLoader } from "./subjectLoader.js";

/** The only subject this feature introduces (FR-013) — mathematics is the sole subject with real
 *  tracked content today, loaded at runtime via subjectLoader.ts instead of statically imported
 *  (029-independent-deployment). */
const MATH_SUBJECT_ID = "math";

export type Grade = "P" | 1 | 2 | 3 | 4 | 5 | 6;

/** One selectable answer for a "choice" question (017-baseline-mastery-tracking). */
export interface QuestionOption {
  /** Stable within one question — submitted as the answer when this option is chosen. */
  id: string;
  label: string;
  /** Optional decorative glyph (e.g. an arrow or "=") shown beside the label, aria-hidden. */
  icon?: string;
}

/**
 *How a question is displayed and answered (017-baseline-mastery-tracking,
 * contracts/question-presentation.contract.md): "equation" is the original numeric-equation shape
 * every exercise used before this feature; "choice" is a small (2-4) fixed set of tappable options,
 * used by baseline skills whose answer isn't a typed number. Either MAY carry a declarative `scene`
 * the activity engine draws in place of the text form (049-activity-engine).
 */
export type QuestionPresentation =
  | { kind: "equation"; equation: string; scene?: SceneData }
  | { kind: "choice"; prompt: string; options: QuestionOption[]; scene?: SceneData };

/**
 * A question normalized for generic display: any exercise package's own question shape (different
 * field names per operation — operandA/operandB, minuend/subtrahend, factorA/factorB,
 * dividend/divisor, or a baseline package's own fields) collapses to one `presentation` and one
 * correct answer, so PracticeSession never needs to know which exercise it's rendering. `raw` is
 * kept so `createMasterySignal` (which needs the exercise-specific question shape) still works
 * unchanged, and so the registry's plugin can still validate the original question object.
 */
export interface NormalizedQuestion {
  raw: unknown;
  id: string;
  grade: Grade;
  presentation: QuestionPresentation;
  /** The same question in French; equals `presentation` for plugins without French content. */
  presentationFr?: QuestionPresentation;
  /** Numeric for an "equation" presentation, the correct option's `id` for a "choice" one. */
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
  /** Difficulty step the game starts at. */
  tier: number;
  questionCount: number;
  estimatedMinutes?: number;
  labels: { en: string; fr: string };
}

export interface ExerciseDefinition {
  /** Stable key used in the UI (operation picker, session routing) — not a competency/plugin id. */
  key: string;
  label: string;
  icon: string;
  /** Matches this exercise's `Plugin.id` in the loaded subject's own plugin registry. */
  pluginId: string;
  /** The primary competency — used for grade-tier lookups (GradePicker) and single-competency display. */
  competency: Competency;
  /**
   * Every competency this exercise's questions may target (017-baseline-mastery-tracking: a
   * baseline module may cover several skills at once, per `Plugin.competencyIds`). Always
   * includes `competency`; for a single-competency exercise this is just `[competency]`.
   */
  competencies: Competency[];
  /**
   * Human-readable label for one of `competencies`, keyed by competency id — only needed for a
   * multi-competency exercise, where the exercise's own `label` isn't specific enough per skill
   * (skillTable.ts). A single-competency exercise omits this and falls back to `label`.
   */
  competencyLabels?: Record<string, string>;
  /**
   * Relative size of this activity within its skill (054-per-activity-scores): the skill score is
   * the weight-averaged score of its activities. Only positive finite values count; default 1.
   */
  weight?: number;
  /** Present for a standalone game: the app runs it with GameSession and ignores createSession. */
  game?: GameInfo;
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

/** The weight an exercise contributes to its skill score: `weight` if finite and > 0, else 1. */
export function activityWeight(exercise: Pick<ExerciseDefinition, "weight">): number {
  const w = exercise.weight;
  return typeof w === "number" && Number.isFinite(w) && w > 0 ? w : 1;
}

/** Shape the mathematics subject module (subjects/mathematics) extends SubjectModule with — the
 *  framework has no compile-time dependency on that repo's source, only this narrow structural
 *  expectation (029-independent-deployment: the framework never imports subject code directly). */
interface MathSubjectModuleShape {
  exercises: ExerciseDefinition[];
}

function loadedMathExercises(): ExerciseDefinition[] {
  const mod = getLoadedSubjectModule(MATH_SUBJECT_ID) as
    | (MathSubjectModuleShape & { subjectId: string })
    | undefined;
  return mod?.exercises ?? [];
}

/**
 * Every exercise the currently-loaded subject(s) offer — empty until mathematics finishes loading
 * (subjectLoader.ts), per FR-002's "shell renders before any subject fetch resolves." This is a
 * real (non-Proxy) array, kept in sync with the loader by mutation (`syncExercisesFromLoader`,
 * called from subjectLoader's notify hook) rather than read live on every access — plain mutation
 * plays correctly with Array.prototype methods (map/filter/some), which a Proxy-based live view
 * does not reliably (Array.prototype algorithms make assumptions about a target's own backing
 * store that a get-trap-only Proxy over a *different* backing array can violate). Every existing
 * consumer (mixedSession.ts, practiceSession.ts, syllabus.ts, subjectSyllabus.ts, GradePicker,
 * skillTable.ts) keeps using `exercises` exactly as before this feature.
 */
export const exercises: ExerciseDefinition[] = [];

subscribeToSubjectLoader(() => {
  syncExercisesFromLoader();
});
syncExercisesFromLoader();

function syncExercisesFromLoader(): void {
  const latest = loadedMathExercises();
  exercises.length = 0;
  exercises.push(...latest);
}

export function getExerciseByKey(key: string): ExerciseDefinition {
  const exercise = exercises.find((e) => e.key === key);
  if (!exercise) throw new Error(`unknown exercise key: ${key}`);
  return exercise;
}
