import type { MasterySignal, Plugin } from "@learncoreskills/plugin-engine";

import { generateSubtractionQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import type { SubtractionQuestion, SubtractionSession, Tier } from "./types.js";

const COMPETENCY_ID = "math.subtraction.mental";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/tier/questionId from the given question.
 */
export function createMasterySignal(
  question: SubtractionQuestion,
  correct: boolean,
  timeMs: number,
  timestamp: number,
): MasterySignal {
  return {
    competencyId: COMPETENCY_ID,
    tier: question.tier,
    correct,
    timeMs,
    timestamp,
    questionId: question.id,
  };
}

/**
 * Deterministic: same (tier, seed) always returns a deep-equal SubtractionSession with exactly 10
 * questions, all at the given tier.
 */
export function createSession(tier: Tier, seed: number): SubtractionSession {
  const rng = createRng(seed);
  const questions: SubtractionQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateSubtractionQuestion(tier, subSeed));
  }
  return { tier, questions };
}

/** The Plugin implementation (004's contract) — trains math.subtraction.mental. */
export const mentalSubtractionPlugin: Plugin<SubtractionQuestion, number> = {
  id: "mental-subtraction",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(tier, seed) {
    return generateSubtractionQuestion(tier, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctDifference };
  },
};
