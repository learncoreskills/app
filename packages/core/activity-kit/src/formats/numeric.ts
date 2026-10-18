import type { ActivityQuestion, FormatBase } from "../types.js";

function correctValueOf(question: ActivityQuestion): number {
  if (question.correctValue === undefined) throw new Error(`question ${question.id} has no correctValue`);
  return question.correctValue;
}

/** Typed number: exact match against `correctValue` (ported from template-numeric-answer). */
export const numeric: FormatBase = {
  prepare: (data) => data,
  check: (question, answer) => answer === correctValueOf(question),
  correctAnswer: correctValueOf,
  toResult: (p, correctAnswer) => ({
    presentation: { kind: "equation", equation: p.prompt, ...(p.scene && { scene: p.scene }) },
    correctAnswer,
  }),
};
