import type { Competency } from "@learncoreskills/competency-model";
import {
  createMasterySignal as createAdditionMasterySignal,
  createSession as createAdditionSession,
} from "@learncoreskills/mental-addition";
import {
  createMasterySignal as createDivisionMasterySignal,
  createSession as createDivisionSession,
} from "@learncoreskills/mental-division";
import {
  createMasterySignal as createMultiplicationMasterySignal,
  createSession as createMultiplicationSession,
} from "@learncoreskills/mental-multiplication";
import {
  createMasterySignal as createSubtractionMasterySignal,
  createSession as createSubtractionSession,
} from "@learncoreskills/mental-subtraction";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import {
  mentalAdditionCompetency,
  mentalDivisionCompetency,
  mentalMultiplicationCompetency,
  mentalSubtractionCompetency,
} from "./curriculum.js";

export type Grade = 1 | 2 | 3 | 4 | 5;

/**
 * A question normalized for generic display: any of the four operation packages' own question
 * shapes (different field names per operation — operandA/operandB, minuend/subtrahend,
 * factorA/factorB, dividend/divisor) collapse to one equation string and one correct answer, so
 * PracticeSession never needs to know which operation it's rendering. `raw` is kept so
 * `createMasterySignal` (which needs the operation-specific question shape) still works
 * unchanged, and so the registry's plugin can still validate the original question object.
 */
export interface NormalizedQuestion {
  raw: unknown;
  id: string;
  grade: Grade;
  equation: string;
  correctAnswer: number;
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
  /** Matches this exercise's `Plugin.id` in `registry.ts`'s `pluginRegistry`. */
  pluginId: string;
  competency: Competency;
  createSession: (grade: Grade, seed: number) => NormalizedSession;
  createMasterySignal: (
    raw: unknown,
    correct: boolean,
    timeMs: number,
    timestamp: number,
  ) => MasterySignal;
}

const additionExercise: ExerciseDefinition = {
  key: "addition",
  label: "Addition",
  icon: "➕",
  pluginId: "mental-addition",
  competency: mentalAdditionCompetency,
  createSession(grade, seed) {
    const session = createAdditionSession(grade, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => ({
        raw: q,
        id: q.id,
        grade: q.grade,
        equation: `${q.operandA} + ${q.operandB}`,
        correctAnswer: q.correctSum,
      })),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createAdditionMasterySignal(
      raw as Parameters<typeof createAdditionMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const subtractionExercise: ExerciseDefinition = {
  key: "subtraction",
  label: "Subtraction",
  icon: "➖",
  pluginId: "mental-subtraction",
  competency: mentalSubtractionCompetency,
  createSession(grade, seed) {
    const session = createSubtractionSession(grade, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => ({
        raw: q,
        id: q.id,
        grade: q.grade,
        equation: `${q.minuend} - ${q.subtrahend}`,
        correctAnswer: q.correctDifference,
      })),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createSubtractionMasterySignal(
      raw as Parameters<typeof createSubtractionMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const multiplicationExercise: ExerciseDefinition = {
  key: "multiplication",
  label: "Multiplication",
  icon: "✖️",
  pluginId: "mental-multiplication",
  competency: mentalMultiplicationCompetency,
  createSession(grade, seed) {
    const session = createMultiplicationSession(grade, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => ({
        raw: q,
        id: q.id,
        grade: q.grade,
        equation: `${q.factorA} × ${q.factorB}`,
        correctAnswer: q.correctProduct,
      })),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createMultiplicationMasterySignal(
      raw as Parameters<typeof createMultiplicationMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const divisionExercise: ExerciseDefinition = {
  key: "division",
  label: "Division",
  icon: "➗",
  pluginId: "mental-division",
  competency: mentalDivisionCompetency,
  createSession(grade, seed) {
    const session = createDivisionSession(grade, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => ({
        raw: q,
        id: q.id,
        grade: q.grade,
        equation: `${q.dividend} ÷ ${q.divisor}`,
        correctAnswer: q.correctQuotient,
      })),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createDivisionMasterySignal(
      raw as Parameters<typeof createDivisionMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

export const exercises: ExerciseDefinition[] = [
  additionExercise,
  subtractionExercise,
  multiplicationExercise,
  divisionExercise,
];

export function getExerciseByKey(key: string): ExerciseDefinition {
  const exercise = exercises.find((e) => e.key === key);
  if (!exercise) throw new Error(`unknown exercise key: ${key}`);
  return exercise;
}
