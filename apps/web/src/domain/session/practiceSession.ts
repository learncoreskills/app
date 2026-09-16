import type { Question } from "@learncoreskills/plugin-engine";

import { appendMasterySignal } from "../../storage/masterySignals.js";
import { getExerciseByKey, type ExerciseDefinition, type NormalizedSession } from "./exerciseRegistry.js";
import type { PracticeSessionSelection } from "./mixedSession.js";
import { pluginRegistry } from "./pluginRegistry.js";

const SESSION_LENGTH = 10;
const QUESTION_TIMEOUT_MS = 30000;

export interface PracticeSessionFeedback {
  correct: boolean;
  reason: "submission" | "timeout";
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
  if (state.currentIndex + 1 >= SESSION_LENGTH) {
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
 * Validates `rawAnswer` via the question's originating plugin, records a "correct"/"wrong-answer"
 * mastery signal via the domain layer (the one caller storage boundary permits, FR-003), and
 * returns the feedback state to show (contract rule 4).
 */
export function submitAnswer(
  childId: string,
  state: PracticeSessionState,
  selections: PracticeSessionSelection[],
  rawAnswer: number | string,
): PracticeSessionFeedback {
  const question = state.session.questions[state.currentIndex]!;
  const exercise = resolveExerciseForQuestion(question.raw, selections);
  const plugin = pluginRegistry.getPlugin(exercise.pluginId)!;

  const { correct } = plugin.validateAnswer(question.raw as Question, rawAnswer);
  const timeMs = Date.now() - state.questionStartedAt;

  appendMasterySignal(
    childId,
    exercise.createMasterySignal(
      question.raw,
      correct,
      timeMs,
      Date.now(),
      correct ? "correct" : "wrong-answer",
    ),
  );

  return { correct, reason: "submission" };
}

/**
 * Builds the "timeout" mastery signal the same way `submitAnswer` builds "correct"/"wrong-answer"
 * (contract rule 3) and returns the feedback state to show.
 */
export function recordTimeout(
  childId: string,
  state: PracticeSessionState,
  selections: PracticeSessionSelection[],
): PracticeSessionFeedback {
  const question = state.session.questions[state.currentIndex]!;
  const exercise = resolveExerciseForQuestion(question.raw, selections);

  appendMasterySignal(
    childId,
    exercise.createMasterySignal(question.raw, false, QUESTION_TIMEOUT_MS, Date.now(), "timeout"),
  );

  return { correct: false, reason: "timeout" };
}

export { advanceState, SESSION_LENGTH, QUESTION_TIMEOUT_MS };
