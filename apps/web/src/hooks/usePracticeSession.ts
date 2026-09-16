import { useEffect, useState } from "react";

import {
  advanceState,
  QUESTION_TIMEOUT_MS,
  recordTimeout,
  resolveExerciseForQuestion,
  submitAnswer,
  SESSION_LENGTH,
  type PracticeSessionFeedback,
  type PracticeSessionState,
} from "../domain/session/practiceSession.js";
import { composeMixedSession, type PracticeSessionSelection } from "../domain/session/mixedSession.js";
import type { NormalizedQuestion } from "../domain/session/exerciseRegistry.js";

const DEFAULT_FEEDBACK_DELAY_MS = 1200;

export interface UsePracticeSessionResult {
  question: NormalizedQuestion | undefined;
  exerciseLabel: string;
  currentIndex: number;
  sessionLength: number;
  secondsRemaining: number;
  feedback: PracticeSessionFeedback | null;
  correctAnswerDisplay: string;
  submitAnswer: (rawAnswer: number | string) => void;
}

/**
 * Thin React adapter (contracts/use-practice-session.hook.md): owns only useState/useEffect/
 * setInterval wiring, delegating every decision to domain/session/practiceSession.ts. MUST NOT
 * import from apps/web/src/storage/* directly (FR-003).
 */
export function usePracticeSession({
  childId,
  selections,
  onComplete,
  feedbackDelayMs = DEFAULT_FEEDBACK_DELAY_MS,
}: {
  childId: string;
  selections: PracticeSessionSelection[];
  onComplete: () => void;
  feedbackDelayMs?: number;
}): UsePracticeSessionResult {
  const [state, setState] = useState<PracticeSessionState>(() => ({
    session: composeMixedSession(selections, Date.now()),
    currentIndex: 0,
    questionStartedAt: Date.now(),
    feedback: null,
  }));
  const [secondsRemaining, setSecondsRemaining] = useState(30);
  const [timedOut, setTimedOut] = useState(false);

  const question = state.session.questions[state.currentIndex];

  // Per-question 100ms countdown tick, independent of React re-render timing (contract rule 2).
  useEffect(() => {
    if (state.feedback !== null || timedOut || !question) return;

    const startTime = state.questionStartedAt;
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 30 - Math.floor(elapsed / 1000));
      setSecondsRemaining(remaining);

      if (elapsed >= QUESTION_TIMEOUT_MS) {
        clearInterval(interval);
        setTimedOut(true);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [state.feedback, state.questionStartedAt, timedOut, question]);

  // Automatic timeout handling (contract rule 3): record the signal, show feedback, then advance.
  useEffect(() => {
    if (!timedOut || state.feedback !== null || !question) return;

    const feedback = recordTimeout(childId, state, selections);
    setState((s) => ({ ...s, feedback }));

    const timeout = setTimeout(() => {
      setTimedOut(false);
      setSecondsRemaining(30);
      const { state: nextState } = advanceState(state);
      if (nextState === undefined) {
        onComplete();
      } else {
        setState(nextState);
      }
    }, feedbackDelayMs);

    return () => clearTimeout(timeout);
    // Deliberately scoped to [timedOut, state.feedback]: this effect only needs to fire on the
    // timeout transition, not on every state/selections/childId identity change (parity with
    // today's PracticeSession.tsx timeout effect).
  }, [timedOut, state.feedback]);

  function handleSubmitAnswer(rawAnswer: number | string) {
    if (state.feedback !== null || !question) return;

    const feedback = submitAnswer(childId, state, selections, rawAnswer);
    setState((s) => ({ ...s, feedback }));
    setTimedOut(false);

    setTimeout(() => {
      setSecondsRemaining(30);
      const { state: nextState } = advanceState({ ...state, feedback });
      if (nextState === undefined) {
        onComplete();
      } else {
        setState(nextState);
      }
    }, feedbackDelayMs);
  }

  const exerciseLabel = question
    ? resolveExerciseForQuestion(question.raw, selections).label
    : "";

  // The correct answer's display text — the raw value itself for an "equation" question, or the
  // matching option's label for a "choice" one (never a bare option id, hook contract).
  const correctAnswerDisplay = question
    ? question.presentation.kind === "choice"
      ? (question.presentation.options.find((o) => o.id === question.correctAnswer)?.label ??
        String(question.correctAnswer))
      : String(question.correctAnswer)
    : "";

  return {
    question,
    exerciseLabel,
    currentIndex: state.currentIndex,
    sessionLength: SESSION_LENGTH,
    secondsRemaining,
    feedback: state.feedback,
    correctAnswerDisplay,
    submitAnswer: handleSubmitAnswer,
  };
}
