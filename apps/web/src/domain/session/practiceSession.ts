import { itemToMasterySignal } from "@learncoreskills/mastery-engine";
import type { MasterySignal, Question } from "@learncoreskills/plugin-engine";
import { recordAnswer } from "@learncoreskills/progress-store";
import type { ActivityHelp, ActivityResultItem } from "@learncoreskills/subject-contract";

import { addSignal } from "../../storage/progressCache.js";
import { getExerciseByKey, type ExerciseDefinition, type NormalizedSession } from "./exerciseRegistry.js";
import type { PracticeSessionSelection } from "./mixedSession.js";
import { pluginRegistry } from "./pluginRegistry.js";

const SESSION_LENGTH = 10;
const QUESTION_TIMEOUT_MS = 30000;

export interface PracticeSessionFeedback {
  correct: boolean;
  reason: "submission" | "timeout";
}

/** The feedback to show, and what happened on the question. */
export interface AnsweredQuestion {
  feedback: PracticeSessionFeedback;
  item: ActivityResultItem;
}

/** The current question's state plus everything needed to render/advance it — the framework-free
 *  core of what `usePracticeSession` exposes (contracts/use-practice-session.hook.md). */
export interface PracticeSessionState {
  session: NormalizedSession;
  currentIndex: number;
  questionStartedAt: number;
  feedback: PracticeSessionFeedback | null;
}

export interface PracticeSessionAdvance {
  /** New state to apply, or undefined when the session is complete (caller should fire onComplete). */
  state: PracticeSessionState | undefined;
}

/**
 * Resolves which exercise a question belongs to by matching the question id's `${pluginId}-`
 * prefix against `selections` (parity with today's `PracticeSession.tsx:44-46` `selections.find`
 * logic) — falling back to `selections[0]` only when no match is found, exactly as today
 * (contracts/use-practice-session.hook.md rule 6).
 */
export function resolveExerciseForQuestion(
  questionRaw: unknown,
  selections: PracticeSessionSelection[],
): ExerciseDefinition {
  const questionId = (questionRaw as { id: string }).id;
  const selection = selections.find((s) =>
    questionId.startsWith(`${getExerciseByKey(s.exerciseKey).pluginId}-`),
  );
  return getExerciseByKey((selection ?? selections[0]!).exerciseKey);
}

/** Advances to the next question (fresh 30s countdown, fresh `questionStartedAt`), or signals
 *  completion when the session's last question was just answered (contract rule 5). */
function advanceState(state: PracticeSessionState): PracticeSessionAdvance {
  if (state.currentIndex + 1 >= state.session.questions.length) {
    return { state: undefined };
  }
  return {
    state: {
      session: state.session,
      currentIndex: state.currentIndex + 1,
      questionStartedAt: Date.now(),
      feedback: null,
    },
  };
}

/**
 * Persists one mastery signal to the single store, IndexedDB, via `progress-store`'s `recordAnswer`
 * (fire-and-forget so a slow/unavailable store never blocks the practice loop, FR-015), and updates
 * the in-memory progress cache so readers see it at once. `subjectId` comes from the exercise's
 * primary competency, since `MasterySignal` itself only carries `competencyId` (data-model.md
 * "Design note: subjectId is denormalized onto stored records").
 */
export function persistSignal(
  childId: string,
  subjectId: string,
  activityKey: string,
  rawSignal: MasterySignal,
): void {
  const signal: MasterySignal = { ...rawSignal, activityKey };
  addSignal(childId, signal);
  recordAnswer({
    childId,
    subjectId,
    competencyId: signal.competencyId,
    grade: signal.grade,
    questionId: signal.questionId,
    correctAnswer: signal.correctAnswer,
    submittedAnswer: signal.submittedAnswer,
    correct: signal.correct,
    timestamp: signal.timestamp,
    timeTakenMs: signal.timeMs,
    activityKey,
    ...(signal.attempts !== undefined && { attempts: signal.attempts }),
    ...(signal.help !== undefined && { help: signal.help }),
    ...(signal.misconception !== undefined && { misconception: signal.misconception }),
  }).catch(() => {
    // Storage unavailable/quota exceeded (FR-015) — the practice loop must never block or crash
    // on a progress-store write failure; isStorageAvailable() is the app's own signal to the user.
  });
}

/** Saves what happened on a question, through the same rule as games (096 W3). The exercise only says what the question was. */
function record(
  childId: string,
  exercise: ExerciseDefinition,
  questionRaw: unknown,
  answered: { correct: boolean; timeMs: number; submitted: number | string; help: ActivityHelp; timedOut: boolean },
): ActivityResultItem {
  const now = Date.now();
  const about = exercise.createMasterySignal(questionRaw, answered.correct, answered.timeMs, now, answered.submitted);
  const item: ActivityResultItem = {
    competencyId: about.competencyId,
    questionId: about.questionId,
    correct: answered.correct,
    attempts: 1,
    help: answered.help,
    timeMs: answered.timeMs,
    correctAnswer: about.correctAnswer,
    submittedAnswer: about.submittedAnswer,
  };
  persistSignal(
    childId,
    exercise.competency.subjectId,
    exercise.key,
    itemToMasterySignal(item, { activityKey: exercise.key, grade: about.grade, timestamp: now, timedOut: answered.timedOut }),
  );
  return item;
}

/** Validates `rawAnswer` via the question's originating plugin, saves it, and says what to show (contract rule 4). */
export function submitAnswer(
  childId: string,
  state: PracticeSessionState,
  selections: PracticeSessionSelection[],
  rawAnswer: number | string,
  help: ActivityHelp = "none",
): AnsweredQuestion {
  const question = state.session.questions[state.currentIndex]!;
  const exercise = resolveExerciseForQuestion(question.raw, selections);
  const plugin = pluginRegistry.getPlugin(exercise.pluginId)!;

  const { correct } = plugin.validateAnswer(question.raw as Question, rawAnswer);
  const timeMs = Date.now() - state.questionStartedAt;
  return {
    feedback: { correct, reason: "submission" },
    item: record(childId, exercise, question.raw, { correct, timeMs, submitted: rawAnswer, help, timedOut: false }),
  };
}

/** The time ran out: saved as not right, the same way as an answer (contract rule 3). */
export function recordTimeout(
  childId: string,
  state: PracticeSessionState,
  selections: PracticeSessionSelection[],
  help: ActivityHelp = "none",
): AnsweredQuestion {
  const question = state.session.questions[state.currentIndex]!;
  const exercise = resolveExerciseForQuestion(question.raw, selections);
  return {
    feedback: { correct: false, reason: "timeout" },
    // "" tells a timeout from any real answer.
    item: record(childId, exercise, question.raw, { correct: false, timeMs: QUESTION_TIMEOUT_MS, submitted: "", help, timedOut: true }),
  };
}

export { advanceState, SESSION_LENGTH, QUESTION_TIMEOUT_MS };
