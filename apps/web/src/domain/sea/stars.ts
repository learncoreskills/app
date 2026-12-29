import { starsForRound } from "@learncoreskills/mastery-engine";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import type { SkillsFrameworkTier } from "../curriculum/skillsFrameworkSkills.js";
import { GRADE_TIER } from "../curriculum/subjectSyllabus.js";

export { starsForRound, THREE_STARS_FROM, TWO_STARS_FROM } from "@learncoreskills/mastery-engine";

/** Stars of a stop; 0 = never finished. The rule itself is the mastery engine's (096 W3). */
export type Stars = 0 | 1 | 2 | 3;
/** Answers in one round, so also how many answers count as "a finished round" in history saved before 095. */
export const ROUND_LENGTH = 10;

/** Key of one stop (an activity at a grade) in the saved stars. */
export function stopKey(tier: SkillsFrameworkTier, activityKey: string): string {
  return `${tier}/${activityKey}`;
}

export interface StopHistory {
  correct: number;
  total: number;
}

/** Answers per stop, from the raw saved answers (which name their activity since 054). */
export function historyByStop(signals: readonly MasterySignal[]): Map<string, StopHistory> {
  const out = new Map<string, StopHistory>();
  // One answer can credit several skills: the same question at the same moment is still one answer.
  const seen = new Set<string>();
  for (const s of signals) {
    if (s.activityKey === undefined) continue;
    const tier = GRADE_TIER[s.grade as keyof typeof GRADE_TIER] ?? "K";
    const key = stopKey(tier, s.activityKey);
    const answer = `${key}|${s.questionId}|${s.timestamp}`;
    if (seen.has(answer)) continue;
    seen.add(answer);
    const entry = out.get(key) ?? { correct: 0, total: 0 };
    entry.total += 1;
    if (s.correct) entry.correct += 1;
    out.set(key, entry);
  }
  return out;
}

/** Stars that history from before the star record is worth: nothing until a round's worth of answers is there. */
export function starsForHistory(history: StopHistory | undefined): Stars {
  if (history === undefined || history.total < ROUND_LENGTH) return 0;
  return starsForRound(history.correct, history.total);
}
