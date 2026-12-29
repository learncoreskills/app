import type { QuestionPresentationResult, Question, SceneData } from "@learncoreskills/plugin-engine";

import type { Rng } from "./rng.js";

/** Resolves a string key from the activity's own string files; throws on a missing key. */
export type Translate = (key: string, vars?: Record<string, string | number>) => string;

/**
 * Fields the base stamps on every question; the rest is whatever `generate` returned (must be
 * JSON-serialisable). Format bases read well-known fields:
 * - choice / scene: `correctId` and `optionIds` (shuffled by the base), scene also `scene`
 * - numeric: `correctValue`
 */
export interface ActivityQuestion extends Question {
  grade: number | "P";
  competencyId: string;
  /** Optional: a variant label inserted in the question id (`<id>-<idPart>-<tier>-<seed>`), for ids that predate the activity folder. */
  idPart?: string;
  correctId?: string;
  optionIds?: string[];
  correctValue?: number;
  scene?: SceneData;
  [field: string]: unknown;
}

/** What `generate` returns: question data without the stamped fields. */
export interface QuestionData {
  /** Optional: one of the manifest competencyIds (default: the first). */
  competencyId?: string;
  /** Optional: a variant label inserted in the question id (`<id>-<idPart>-<tier>-<seed>`), for ids that predate the activity folder. */
  idPart?: string;
  correctId?: string;
  optionIds?: string[];
  correctValue?: number;
  scene?: SceneData;
  [field: string]: unknown;
}

/** What `present` returns. `correctAnswer` defaults to the format's own (correctId / correctValue). */
export interface ActivityPresentation {
  /** Optional: show this question as a typed equation or a choice whatever the activity format (activities that mix both). */
  kind?: "equation" | "choice";
  prompt: string;
  options?: { id: string; label: string; icon?: string }[];
  scene?: SceneData;
  correctAnswer?: number | string;
}

/** Everything a format base contributes to an activity. */
export interface FormatBase {
  /** Post-process freshly generated data with the seeded rng (choice/scene shuffle their options). */
  prepare(data: QuestionData, rng: Rng): QuestionData;
  /** Default answer check. */
  check(question: ActivityQuestion, answer: unknown): boolean;
  /** Default correct answer when `present` does not return one. */
  correctAnswer(question: ActivityQuestion): number | string;
  /** Shape the shared presentation. */
  toResult(p: ActivityPresentation, correctAnswer: number | string): QuestionPresentationResult;
}
