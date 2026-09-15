import type { MasterySignal, Plugin } from "@learncoreskills/plugin-engine";

import { generateNegativeNumbersQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import {
  COMPETENCY_ID,
  type Grade,
  type NegativeNumbersQuestion,
  type NegativeNumbersSession,
} from "./types.js";

/** Pure. Sources grade/questionId from the given question. */
export function createMasterySignal(
  question: NegativeNumbersQuestion,
  correct: boolean,
  timeMs: number,
  timestamp: number,
  endReason?: "correct" | "wrong-answer" | "timeout",
): MasterySignal {
  return {
    competencyId: COMPETENCY_ID,
    grade: question.grade,
    correct,
    timeMs,
    timestamp,
    questionId: question.id,
    ...(endReason && { endReason }),
  };
}

/**
 * Deterministic: same (grade, seed) always returns a deep-equal NegativeNumbersSession with
 * exactly 10 questions, all at the given grade.
 */
export function createSession(grade: Grade, seed: number): NegativeNumbersSession {
  const rng = createRng(seed);
  const questions: NegativeNumbersQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateNegativeNumbersQuestion(grade, subSeed));
  }
  return { grade, questions };
}

/** The Plugin implementation — trains math.number-sense.negative-numbers. */
export const numberSenseNegativeNumbersPlugin: Plugin<NegativeNumbersQuestion, number | string> = {
  id: "number-sense-negative-numbers",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(grade, seed) {
    return generateNegativeNumbersQuestion(grade, seed);
  },
  validateAnswer(question, answer) {
    if (question.kind === "compare") {
      return { correct: answer === question.correctOptionId };
    }
    return { correct: answer === question.numericAnswer };
  },
};
