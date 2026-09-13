import type { MasterySignal, Plugin } from "@learncoreskills/plugin-engine";

import { generateAdditionQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import type { AdditionQuestion, AdditionSession, Tier } from "./types.js";

const COMPETENCY_ID = "math.addition.mental";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/tier/questionId from the given question.
 */
export function createMasterySignal(
  question: AdditionQuestion,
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
 * Deterministic: same (tier, seed) always returns a deep-equal AdditionSession with exactly 10
 * questions, all at the given tier.
 */
export function createSession(tier: Tier, seed: number): AdditionSession {
  const rng = createRng(seed);
  const questions: AdditionQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateAdditionQuestion(tier, subSeed));
  }
  return { tier, questions };
}

/** The Plugin implementation (004's contract) — trains math.addition.mental. */
export const mentalAdditionPlugin: Plugin<AdditionQuestion, number> = {
  id: "mental-addition",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(tier, seed) {
    return generateAdditionQuestion(tier, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctSum };
  },
};
