import type { MasterySignal } from "@learncoreskills/plugin-engine";

export function makeSignals(options: {
  competencyId: string;
  tier: number;
  count: number;
  correct: number;
  startTimestamp?: number;
}): MasterySignal[] {
  const { competencyId, tier, count, correct, startTimestamp = 0 } = options;
  return Array.from({ length: count }, (_, i) => ({
    competencyId,
    tier,
    correct: i < correct,
    timeMs: 1000,
    timestamp: startTimestamp + i,
    questionId: `${competencyId}-${tier}-${startTimestamp + i}`,
  }));
}
