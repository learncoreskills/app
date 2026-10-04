import { recordAnswer } from "@learncoreskills/progress-store";
import type { MasterySignal, Question } from "@learncoreskills/plugin-engine";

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
 * Persists one mastery signal to both the existing localStorage log (`masterySignals.ts` —
 * unrelated 012-progression-radar-chart mastery/syllabus computation, still live and out of this
 * feature's scope) and, additively, `progress-store`'s `recordAnswer` (FR-003, this feature's
 * per-subject recent-history + monthly-score tracking). The `recordAnswer` write is
 * fire-and-forget so a slow/unavailable store never blocks the practice loop (FR-015). `subjectId`
 * comes from the exercise's primary competency, since `MasterySignal` itself only carries
 * `competencyId` (data-model.md "Design note: subjectId is denormalized onto stored records").
 */
function persistSignal(
  childId: string,
  subjectId: string,
  activityKey: string,
  rawSignal: MasterySignal,
): void {
  const signal: MasterySignal = { ...rawSignal, activityKey };
  appendMasterySignal(childId, signal);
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
  }).catch(() => {
    // Storage unavailable/quota exceeded (FR-015) — the practice loop must never block or crash
    // on a progress-store write failure; isStorageAvailable() is the app's own signal to the user.
  });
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

  persistSignal(
    childId,
    exercise.competency.subjectId,
    exercise.key,
    exercise.createMasterySignal(
      question.raw,
      correct,
      timeMs,
      Date.now(),
      rawAnswer,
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

  persistSignal(
    childId,
    exercise.competency.subjectId,
    exercise.key,
    // No answer was submitted before the timeout — "" distinguishes this from any real answer
    // value (numeric or option-id) in submittedAnswer.
    exercise.createMasterySignal(question.raw, false, QUESTION_TIMEOUT_MS, Date.now(), "", "timeout"),
  );

  return { correct: false, reason: "timeout" };
}

export { advanceState, SESSION_LENGTH, QUESTION_TIMEOUT_MS };
