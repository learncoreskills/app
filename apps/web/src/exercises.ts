import type { Competency } from "@learncoreskills/competency-model";
import {
  createMasterySignal as createBaselineCalendarTimeBasicsMasterySignal,
  createSession as createBaselineCalendarTimeBasicsSession,
} from "@learncoreskills/baseline-calendar-time-basics";
import {
  createMasterySignal as createBaselineConcreteArithmeticMasterySignal,
  createSession as createBaselineConcreteArithmeticSession,
} from "@learncoreskills/baseline-concrete-addition-subtraction";
import {
  createMasterySignal as createBaselineCountingQuantitiesMasterySignal,
  createSession as createBaselineCountingQuantitiesSession,
} from "@learncoreskills/baseline-counting-quantities";
import {
  createMasterySignal as createBaselineDirectComparisonMasterySignal,
  createSession as createBaselineDirectComparisonSession,
} from "@learncoreskills/baseline-direct-comparison";
import {
  createMasterySignal as createBaselinePositionalLanguageMasterySignal,
  createSession as createBaselinePositionalLanguageSession,
} from "@learncoreskills/baseline-positional-language";
import {
  createMasterySignal as createBaselineShapeRecognitionMasterySignal,
  createSession as createBaselineShapeRecognitionSession,
} from "@learncoreskills/baseline-shape-recognition";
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
  baselineCompareGroupsCompetency,
  baselineConcreteArithmeticCompetency,
  baselineCountingCompetency,
  baselineDayOrderCompetency,
  baselineDaysOfWeekCompetency,
  baselineDigitsCompetency,
  baselineDirectComparisonCompetency,
  baselinePositionCompetency,
  baselineShapesCompetency,
  baselineSubitizingCompetency,
  mentalAdditionCompetency,
  mentalDivisionCompetency,
  mentalMultiplicationCompetency,
  mentalSubtractionCompetency,
} from "./curriculum.js";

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
  /** Matches this exercise's `Plugin.id` in `registry.ts`'s `pluginRegistry`. */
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

const additionExercise: ExerciseDefinition = {
  key: "addition",
  label: "Addition",
  icon: "➕",
  pluginId: "mental-addition",
  competency: mentalAdditionCompetency,
  competencies: [mentalAdditionCompetency],
  createSession(grade, seed) {
    const session = createAdditionSession(grade as 1 | 2 | 3 | 4 | 5, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => ({
        raw: q,
        id: q.id,
        grade: q.grade,
        presentation: { kind: "equation", equation: `${q.operandA} + ${q.operandB}` },
        correctAnswer: q.correctSum,
      })),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createAdditionMasterySignal(
      raw as Parameters<typeof createAdditionMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const subtractionExercise: ExerciseDefinition = {
  key: "subtraction",
  label: "Subtraction",
  icon: "➖",
  pluginId: "mental-subtraction",
  competency: mentalSubtractionCompetency,
  competencies: [mentalSubtractionCompetency],
  createSession(grade, seed) {
    const session = createSubtractionSession(grade as 1 | 2 | 3 | 4 | 5, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => ({
        raw: q,
        id: q.id,
        grade: q.grade,
        presentation: { kind: "equation", equation: `${q.minuend} - ${q.subtrahend}` },
        correctAnswer: q.correctDifference,
      })),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createSubtractionMasterySignal(
      raw as Parameters<typeof createSubtractionMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const multiplicationExercise: ExerciseDefinition = {
  key: "multiplication",
  label: "Multiplication",
  icon: "✖️",
  pluginId: "mental-multiplication",
  competency: mentalMultiplicationCompetency,
  competencies: [mentalMultiplicationCompetency],
  createSession(grade, seed) {
    const session = createMultiplicationSession(grade as 1 | 2 | 3 | 4 | 5, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => ({
        raw: q,
        id: q.id,
        grade: q.grade,
        presentation: { kind: "equation", equation: `${q.factorA} × ${q.factorB}` },
        correctAnswer: q.correctProduct,
      })),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createMultiplicationMasterySignal(
      raw as Parameters<typeof createMultiplicationMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const divisionExercise: ExerciseDefinition = {
  key: "division",
  label: "Division",
  icon: "➗",
  pluginId: "mental-division",
  competency: mentalDivisionCompetency,
  competencies: [mentalDivisionCompetency],
  createSession(grade, seed) {
    const session = createDivisionSession(grade as 1 | 2 | 3 | 4 | 5, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => ({
        raw: q,
        id: q.id,
        grade: q.grade,
        presentation: { kind: "equation", equation: `${q.dividend} ÷ ${q.divisor}` },
        correctAnswer: q.correctQuotient,
      })),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp, endReason) =>
    createDivisionMasterySignal(
      raw as Parameters<typeof createDivisionMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
      endReason,
    ),
};

const baselineCountingQuantitiesExercise: ExerciseDefinition = {
  key: "baseline-counting-quantities",
  label: "Counting & Quantities",
  icon: "🔢",
  pluginId: "baseline-counting-quantities",
  competency: baselineCountingCompetency,
  competencies: [
    baselineCountingCompetency,
    baselineSubitizingCompetency,
    baselineDigitsCompetency,
    baselineCompareGroupsCompetency,
  ],
  competencyLabels: {
    [baselineCountingCompetency.id]: "Counting to 20",
    [baselineSubitizingCompetency.id]: "Subitizing to 5",
    [baselineDigitsCompetency.id]: "Recognising digits",
    [baselineCompareGroupsCompetency.id]: "Comparing groups",
  },
  createSession(grade, seed) {
    const session = createBaselineCountingQuantitiesSession(grade as 1, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => {
        if (q.kind === "counting" || q.kind === "subitizing") {
          return {
            raw: q,
            id: q.id,
            grade: q.grade,
            presentation: { kind: "equation", equation: q.emoji.repeat(q.count) },
            correctAnswer: q.correctAnswer,
          };
        }
        if (q.kind === "digit") {
          return {
            raw: q,
            id: q.id,
            grade: q.grade,
            presentation: {
              kind: "choice",
              prompt: `${q.emoji.repeat(q.count)} — which number is this?`,
              options: q.options,
            },
            correctAnswer: q.correctOptionId,
          };
        }
        return {
          raw: q,
          id: q.id,
          grade: q.grade,
          presentation: {
            kind: "choice",
            prompt: `${q.leftEmoji.repeat(q.leftCount)}   vs   ${q.rightEmoji.repeat(q.rightCount)} — which side has more?`,
            options: q.options,
          },
          correctAnswer: q.correctOptionId,
        };
      }),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createBaselineCountingQuantitiesMasterySignal(
      raw as Parameters<typeof createBaselineCountingQuantitiesMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const baselineConcreteAdditionSubtractionExercise: ExerciseDefinition = {
  key: "baseline-concrete-addition-subtraction",
  label: "Concrete Addition & Subtraction",
  icon: "🍎",
  pluginId: "baseline-concrete-addition-subtraction",
  competency: baselineConcreteArithmeticCompetency,
  competencies: [baselineConcreteArithmeticCompetency],
  createSession(grade, seed) {
    const session = createBaselineConcreteArithmeticSession(grade as 1, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => ({
        raw: q,
        id: q.id,
        grade: q.grade,
        presentation: {
          kind: "equation",
          equation: `${q.emoji.repeat(q.leftCount)} ${q.operator} ${q.emoji.repeat(q.rightCount)}`,
        },
        correctAnswer: q.correctAnswer,
      })),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createBaselineConcreteArithmeticMasterySignal(
      raw as Parameters<typeof createBaselineConcreteArithmeticMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const baselineDirectComparisonExercise: ExerciseDefinition = {
  key: "baseline-direct-comparison",
  label: "Direct Comparison",
  icon: "⚖️",
  pluginId: "baseline-direct-comparison",
  competency: baselineDirectComparisonCompetency,
  competencies: [baselineDirectComparisonCompetency],
  createSession(grade, seed) {
    const session = createBaselineDirectComparisonSession(grade as 1, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => ({
        raw: q,
        id: q.id,
        grade: q.grade,
        presentation: { kind: "choice", prompt: q.prompt, options: q.options },
        correctAnswer: q.correctOptionId,
      })),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createBaselineDirectComparisonMasterySignal(
      raw as Parameters<typeof createBaselineDirectComparisonMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const baselineCalendarTimeBasicsExercise: ExerciseDefinition = {
  key: "baseline-calendar-time-basics",
  label: "Calendar & Time Basics",
  icon: "📅",
  pluginId: "baseline-calendar-time-basics",
  competency: baselineDayOrderCompetency,
  competencies: [baselineDayOrderCompetency, baselineDaysOfWeekCompetency],
  competencyLabels: {
    [baselineDayOrderCompetency.id]: "Order of the day",
    [baselineDaysOfWeekCompetency.id]: "Days of the week",
  },
  createSession(grade, seed) {
    const session = createBaselineCalendarTimeBasicsSession(grade as 1, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => ({
        raw: q,
        id: q.id,
        grade: q.grade,
        presentation: { kind: "choice", prompt: q.prompt, options: q.options },
        correctAnswer: q.correctOptionId,
      })),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createBaselineCalendarTimeBasicsMasterySignal(
      raw as Parameters<typeof createBaselineCalendarTimeBasicsMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const baselineShapeRecognitionExercise: ExerciseDefinition = {
  key: "baseline-shape-recognition",
  label: "Shape Recognition",
  icon: "🔺",
  pluginId: "baseline-shape-recognition",
  competency: baselineShapesCompetency,
  competencies: [baselineShapesCompetency],
  createSession(grade, seed) {
    const session = createBaselineShapeRecognitionSession(grade as 1, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => ({
        raw: q,
        id: q.id,
        grade: q.grade,
        presentation: {
          kind: "choice",
          prompt: `${q.emoji} — what shape is this?`,
          options: q.options,
        },
        correctAnswer: q.correctOptionId,
      })),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createBaselineShapeRecognitionMasterySignal(
      raw as Parameters<typeof createBaselineShapeRecognitionMasterySignal>[0],
      correct,
      timeMs,
      timestamp,
    ),
};

const baselinePositionalLanguageExercise: ExerciseDefinition = {
  key: "baseline-positional-language",
  label: "Positional Language",
  icon: "📍",
  pluginId: "baseline-positional-language",
  competency: baselinePositionCompetency,
  competencies: [baselinePositionCompetency],
  createSession(grade, seed) {
    const session = createBaselinePositionalLanguageSession(grade as 1, seed);
    return {
      grade: session.grade,
      questions: session.questions.map((q) => ({
        raw: q,
        id: q.id,
        grade: q.grade,
        presentation: {
          kind: "choice",
          prompt: `${q.scene}\nWhere is ${q.subjectLabel}?`,
          options: q.options,
        },
        correctAnswer: q.correctOptionId,
      })),
    };
  },
  createMasterySignal: (raw, correct, timeMs, timestamp) =>
    createBaselinePositionalLanguageMasterySignal(
      raw as Parameters<typeof createBaselinePositionalLanguageMasterySignal>[0],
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
  baselineCountingQuantitiesExercise,
  baselineConcreteAdditionSubtractionExercise,
  baselineDirectComparisonExercise,
  baselineCalendarTimeBasicsExercise,
  baselineShapeRecognitionExercise,
  baselinePositionalLanguageExercise,
];

export function getExerciseByKey(key: string): ExerciseDefinition {
  const exercise = exercises.find((e) => e.key === key);
  if (!exercise) throw new Error(`unknown exercise key: ${key}`);
  return exercise;
}
