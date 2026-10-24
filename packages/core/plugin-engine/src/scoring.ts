import type { MasterySignal, Plugin, Question } from "./types.js";

/**
 * 079 F9: the one public scoring/result surface every activity is scored through. It holds no
 * activity logic: the plugin decides correctness (`validateAnswer`), this adapter only shapes that
 * verdict plus the context into the stable `MasterySignal` the app records.
 */
export interface ScoreContext {
  /** The competency the answer counts for (one of `plugin.competencyIds`). */
  competencyId: string;
  /** The grade the question was generated at. */
  grade: number;
  /** Milliseconds the child took. */
  timeMs: number;
  /** Unix epoch ms when the answer was recorded. */
  timestamp: number;
  /** The correct answer, kept for the progress record. */
  correctAnswer: number | string;
  /** The activity key (054), when known. */
  activityKey?: string;
  /** Set when the time ran out instead of an answer being given. */
  timedOut?: boolean;
}

/** Scores one answer through the plugin and returns the result in the shared shape. */
export function scoreAnswer<Q extends Question, A>(
  plugin: Plugin<Q, A>,
  question: Q,
  answer: A,
  context: ScoreContext,
): MasterySignal {
  if (!plugin.competencyIds.includes(context.competencyId)) {
    throw new Error(`Plugin "${plugin.id}" does not train competency "${context.competencyId}"`);
  }
  const correct = context.timedOut === true ? false : plugin.validateAnswer(question, answer).correct;
  const endReason = context.timedOut === true ? "timeout" : correct ? "correct" : "wrong-answer";
  return {
    competencyId: context.competencyId,
    grade: context.grade,
    correct,
    timeMs: context.timeMs,
    timestamp: context.timestamp,
    questionId: question.id,
    endReason,
    correctAnswer: context.correctAnswer,
    submittedAnswer: context.timedOut === true ? "" : typeof answer === "number" || typeof answer === "string" ? answer : JSON.stringify(answer),
    ...(context.activityKey !== undefined && { activityKey: context.activityKey }),
  };
}
