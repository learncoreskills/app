import type { MasterySignal, Plugin } from "@learncoreskills/plugin-engine";

import { generateMultiplicationQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import type { MultiplicationQuestion, MultiplicationSession, Tier } from "./types.js";

const COMPETENCY_ID = "math.multiplication.mental";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/tier/questionId from the given question.
 */
export function createMasterySignal(
  question: MultiplicationQuestion,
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
 * Deterministic: same (tier, seed) always returns a deep-equal MultiplicationSession with exactly
 * 10 questions, all at the given tier.
 */
export function createSession(tier: Tier, seed: number): MultiplicationSession {
  const rng = createRng(seed);
  const questions: MultiplicationQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateMultiplicationQuestion(tier, subSeed));
  }
  return { tier, questions };
}

/** The Plugin implementation (004's contract) — trains math.multiplication.mental. */
export const mentalMultiplicationPlugin: Plugin<MultiplicationQuestion, number> = {
  id: "mental-multiplication",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(tier, seed) {
    return generateMultiplicationQuestion(tier, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctProduct };
  },
};
