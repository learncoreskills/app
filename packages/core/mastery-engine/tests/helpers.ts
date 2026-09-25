import type { MasterySignal } from "@learncoreskills/plugin-engine";

export function makeSignals(options: {
  competencyId: string;
  grade: number;
  count: number;
  correct: number;
  startTimestamp?: number;
}): MasterySignal[] {
  const { competencyId, grade, count, correct, startTimestamp = 0 } = options;
  return Array.from({ length: count }, (_, i) => ({
    competencyId,
    grade,
    correct: i < correct,
    timeMs: 1000,
    timestamp: startTimestamp + i,
    questionId: `${competencyId}-${grade}-${startTimestamp + i}`,
    correctAnswer: 1,
    submittedAnswer: i < correct ? 1 : 0,
  }));
}
