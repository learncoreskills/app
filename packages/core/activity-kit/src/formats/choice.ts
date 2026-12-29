import type { Rng } from "../rng.js";
import { shuffle } from "../rng.js";
import type { ActivityPresentation, ActivityQuestion, FormatBase, QuestionData } from "../types.js";

/** Shuffles `optionIds` with the seeded rng (ported from template-multiple-choice); tracked by id, not position. */
export function shuffleOptions(data: QuestionData, rng: Rng): QuestionData {
  return data.optionIds === undefined ? data : { ...data, optionIds: shuffle(rng, data.optionIds) };
}

export function correctIdOf(question: ActivityQuestion): string {
  if (question.correctId === undefined) throw new Error(`question ${question.id} has no correctId`);
  return question.correctId;
}

export function choiceResult(p: ActivityPresentation, correctAnswer: number | string) {
  return {
    presentation: {
      kind: "choice" as const,
      prompt: p.prompt,
      options: p.options ?? [],
      ...(p.scene && { scene: p.scene }),
    },
    correctAnswer,
  };
}

/** Multiple choice: the answer is the chosen option's id. */
export const choice: FormatBase = {
  prepare: shuffleOptions,
  check: (question, answer) => answer === correctIdOf(question),
  correctAnswer: correctIdOf,
  toResult: choiceResult,
};
