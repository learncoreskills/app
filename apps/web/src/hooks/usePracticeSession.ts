import { useEffect, useMemo, useState } from "react";

import { computeMasteryFraction, type MasteryFraction } from "@learncoreskills/mastery-engine";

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
import {
  composeMixedSession,
  type PracticeSessionSelection,
} from "../domain/session/mixedSession.js";
import type { NormalizedQuestion } from "../domain/session/exerciseRegistry.js";
import { useMasterySignals } from "./useMasterySignals.js";

const DEFAULT_FEEDBACK_DELAY_MS = 1200;

export interface UsePracticeSessionResult {
  question: NormalizedQuestion | undefined;
  exerciseLabel: string;
  currentIndex: number;
  sessionLength: number;
  secondsRemaining: number;
  feedback: PracticeSessionFeedback | null;
  correctAnswerDisplay: string;
  /** The current question's competency score (048-syllabus-progress-score US3), `undefined` when
   *  no attempts have been recorded yet. Recomputed after every submitAnswer/recordTimeout call. */
  score: MasteryFraction | undefined;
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
  feedbackDelayFor,
}: {
  childId: string;
  selections: PracticeSessionSelection[];
  onComplete: () => void;
  feedbackDelayMs?: number;
  /** Per-question minimum feedback time, e.g. so an answer animation can finish (049). */
  feedbackDelayFor?: (question: NormalizedQuestion) => number;
}): UsePracticeSessionResult {
  const [state, setState] = useState<PracticeSessionState>(() => ({
    session: composeMixedSession(selections, Date.now()),
    currentIndex: 0,
    questionStartedAt: Date.now(),
    feedback: null,
  }));
  const [secondsRemaining, setSecondsRemaining] = useState(30);
  const [timedOut, setTimedOut] = useState(false);
  const [signalVersion, setSignalVersion] = useState(0);
  const readMasterySignals = useMasterySignals();

  const question = state.session.questions[state.currentIndex];
  const feedbackDelay =
    question && feedbackDelayFor
      ? Math.max(feedbackDelayMs, feedbackDelayFor(question))
      : feedbackDelayMs;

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
    setSignalVersion((v) => v + 1);

    const timeout = setTimeout(() => {
      setTimedOut(false);
      setSecondsRemaining(30);
      const { state: nextState } = advanceState(state);
      if (nextState === undefined) {
        onComplete();
      } else {
        setState(nextState);
      }
    }, feedbackDelay);

    return () => clearTimeout(timeout);
    // Deliberately scoped to [timedOut, state.feedback]: this effect only needs to fire on the
    // timeout transition, not on every state/selections/childId identity change (parity with
    // today's PracticeSession.tsx timeout effect).
  }, [timedOut, state.feedback]);

  function handleSubmitAnswer(rawAnswer: number | string) {
    if (state.feedback !== null || !question) return;

    const feedback = submitAnswer(childId, state, selections, rawAnswer);
    setState((s) => ({ ...s, feedback }));
    setSignalVersion((v) => v + 1);
    setTimedOut(false);

    setTimeout(() => {
      setSecondsRemaining(30);
      const { state: nextState } = advanceState({ ...state, feedback });
      if (nextState === undefined) {
        onComplete();
      } else {
        setState(nextState);
      }
    }, feedbackDelay);
  }

  const exerciseLabel = question ? resolveExerciseForQuestion(question.raw, selections).label : "";

  // Recomputed whenever signalVersion bumps (every submitAnswer/recordTimeout call persists a new
  // signal synchronously, per storage/masterySignals.ts's appendMasterySignal), so the displayed
  // score stays live within the session (048-syllabus-progress-score FR-006).
  const score = useMemo(() => {
    if (!question) return undefined;
    const exercise = resolveExerciseForQuestion(question.raw, selections);
    return computeMasteryFraction(readMasterySignals(childId), exercise.competency);
  }, [question, selections, childId, signalVersion]);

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
    score,
    submitAnswer: handleSubmitAnswer,
  };
}
