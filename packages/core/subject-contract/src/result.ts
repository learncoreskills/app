import type { GameItem } from "./game.js";

/** What helped the child with one question: nothing, a hint of the activity, or a creature's power. */
export type ActivityHelp = "none" | "hint" | "power";

/**
 * What happened on one question (spec 096, W3). Every activity reports this same record, whether it asks questions
 * or is a standalone game. It says what happened, never what it is worth: stars and progress are the mastery
 * engine's job.
 */
export interface ActivityResultItem {
  competencyId: string;
  questionId: string;
  /** Right on the first try. */
  correct: boolean;
  /** Tries the child needed, 1 or more. */
  attempts: number;
  help: ActivityHelp;
  /** The kind of mistake, when the activity can tell. */
  misconception?: string;
  /** Milliseconds spent on the question. */
  timeMs: number;
  correctAnswer: number | string;
  /** What the child gave; "" when the time ran out. */
  submittedAnswer: number | string;
}

/** One finished round of an activity. */
export interface ActivityResult {
  activityId: string;
  subjectId: string;
  tier: number | "P";
  items: readonly ActivityResultItem[];
}

/** The record of one question of a standalone game. */
export function gameItemToResultItem(item: GameItem): ActivityResultItem {
  return {
    competencyId: item.competencyId,
    questionId: item.questionId,
    correct: item.correct && item.attempts === 1,
    attempts: item.attempts,
    help: item.hintsUsed > 0 ? "hint" : "none",
    ...(item.misconception !== undefined && { misconception: item.misconception }),
    timeMs: item.timeMs,
    correctAnswer: item.correctAnswer,
    submittedAnswer: item.submittedAnswer,
  };
}
