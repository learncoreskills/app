import type { MasterySignal, Plugin } from "@learncoreskills/plugin-engine";

import { generateDivisionQuestion } from "./generate.js";
import { createRng } from "./rng.js";
import type { DivisionQuestion, DivisionSession, Tier } from "./types.js";

const COMPETENCY_ID = "math.division.mental";

/**
 * Pure. Produces exactly the shared MasterySignal shape from 004-exercise-plugin-engine,
 * sourcing competencyId/tier/questionId from the given question.
 */
export function createMasterySignal(
  question: DivisionQuestion,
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
 * Deterministic: same (tier, seed) always returns a deep-equal DivisionSession with exactly 10
 * questions, all at the given tier.
 */
export function createSession(tier: Tier, seed: number): DivisionSession {
  const rng = createRng(seed);
  const questions: DivisionQuestion[] = [];
  for (let i = 0; i < 10; i++) {
    const subSeed = Math.floor(rng() * 0xffffffff);
    questions.push(generateDivisionQuestion(tier, subSeed));
  }
  return { tier, questions };
}

/** The Plugin implementation (004's contract) — trains math.division.mental. */
export const mentalDivisionPlugin: Plugin<DivisionQuestion, number> = {
  id: "mental-division",
  competencyIds: [COMPETENCY_ID],
  generateQuestion(tier, seed) {
    return generateDivisionQuestion(tier, seed);
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.correctQuotient };
  },
};
