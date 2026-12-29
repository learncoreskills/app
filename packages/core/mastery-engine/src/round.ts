/**
 * The one place where what a child did becomes stars and progress (spec 096, W3). Every activity, question or game,
 * goes through here, so the same answers are always worth the same.
 */
import type { MasterySignal } from "@learncoreskills/plugin-engine";
import type { ActivityResultItem } from "@learncoreskills/subject-contract";

/** 1 = tried, 2 = half right or more, 3 = 80 % right or more. */
export type RoundStars = 1 | 2 | 3;
export const TWO_STARS_FROM = 50;
export const THREE_STARS_FROM = 80;

export interface RoundScore {
  /** Questions right on the first try, with or without help. */
  correct: number;
  total: number;
  /** A hint or a creature helped at least once. */
  helped: boolean;
}

/** Counts a round. `asked` is the length of the round when it can be longer than the questions answered. */
export function scoreRound(items: readonly ActivityResultItem[], asked = items.length): RoundScore {
  return {
    correct: items.filter((i) => i.correct).length,
    total: Math.max(asked, items.length),
    helped: items.some((i) => i.help !== "none"),
  };
}

/** Stars of a finished round. A round played with help earns two at most. */
export function starsForRound(correct: number, total: number, helped = false): RoundStars {
  const percent = total <= 0 ? 0 : (correct / total) * 100;
  const stars = percent >= THREE_STARS_FROM ? 3 : percent >= TWO_STARS_FROM ? 2 : 1;
  return helped && stars === 3 ? 2 : stars;
}

/** Whether an answer counts towards progress: right on the first try and without any help. */
export function showsMastery(item: ActivityResultItem): boolean {
  return item.correct && item.help === "none";
}

/** The answer as it is saved. `correct` is what counts towards progress; tries and help are kept next to it. */
export function itemToMasterySignal(
  item: ActivityResultItem,
  context: { activityKey: string; grade: number; timestamp: number; timedOut?: boolean },
): MasterySignal {
  const correct = showsMastery(item);
  return {
    competencyId: item.competencyId,
    grade: context.grade,
    correct,
    timeMs: item.timeMs,
    timestamp: context.timestamp,
    questionId: item.questionId,
    endReason: context.timedOut === true ? "timeout" : correct ? "correct" : "wrong-answer",
    correctAnswer: item.correctAnswer,
    submittedAnswer: item.submittedAnswer,
    activityKey: context.activityKey,
    ...(item.attempts > 1 && { attempts: item.attempts }),
    ...(item.help !== "none" && { help: item.help }),
    ...(item.misconception !== undefined && { misconception: item.misconception }),
  };
}
