import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { getLoadedSubjectModule } from "./subjectLoader.js";

/** The only subject this feature introduces (FR-013) — mathematics is the sole subject with real
 *  tracked content today, loaded at runtime via subjectLoader.ts instead of statically imported
 *  (029-independent-deployment). */
const MATH_SUBJECT_ID = "math";

export type Grade = "P" | 1 | 2 | 3 | 4 | 5;

/** One selectable answer for a "choice" question (017-baseline-mastery-tracking). */
export interface QuestionOption {
  /** Stable within one question — submitted as the answer when this option is chosen. */
  id: string;
  label: string;
}

/**
 * How a question is displayed and answered (017-baseline-mastery-tracking,
 * contracts/question-presentation.contract.md): "equation" is the original numeric-equation shape
 * every exercise used before this feature; "choice" is a small (2-4) fixed set of tappable options,
 * used by baseline skills whose answer isn't a typed number.
 */
export type QuestionPresentation =
  | { kind: "equation"; equation: string }
  | { kind: "choice"; prompt: string; options: QuestionOption[] };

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
  /** Numeric for an "equation" presentation, the correct option's `id` for a "choice" one. */
  correctAnswer: number | string;
}

export interface NormalizedSession {
  grade: Grade;
  questions: NormalizedQuestion[];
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
  createSession: (grade: Grade, seed: number) => NormalizedSession;
  createMasterySignal: (
    raw: unknown,
    correct: boolean,
    timeMs: number,
    timestamp: number,
    endReason?: "correct" | "wrong-answer" | "timeout",
  ) => MasterySignal;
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
 * (subjectLoader.ts), per FR-002's "shell renders before any subject fetch resolves." Reading this
 * as a live getter (rather than a snapshot array captured at import time) means every consumer
 * automatically sees the populated list once the subject becomes `ready`, with no consumer needing
 * to change (mixedSession.ts, practiceSession.ts, syllabus.ts, subjectSyllabus.ts, GradePicker,
 * skillTable.ts all keep using `exercises` exactly as before this feature).
 */
export const exercises: ExerciseDefinition[] = new Proxy([] as ExerciseDefinition[], {
  get(_target, prop, receiver) {
    return Reflect.get(loadedMathExercises(), prop, receiver);
  },
  ownKeys() {
    return Reflect.ownKeys(loadedMathExercises());
  },
  getOwnPropertyDescriptor(_target, prop) {
    return Reflect.getOwnPropertyDescriptor(loadedMathExercises(), prop);
  },
});

export function getExerciseByKey(key: string): ExerciseDefinition {
  const exercise = loadedMathExercises().find((e) => e.key === key);
  if (!exercise) throw new Error(`unknown exercise key: ${key}`);
  return exercise;
}
