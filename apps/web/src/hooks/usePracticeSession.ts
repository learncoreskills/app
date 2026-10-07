import { useEffect, useMemo, useRef, useState } from "react";

import { computeActivityScore, type ActivityScore } from "@learncoreskills/mastery-engine";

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
import { exercises, type NormalizedQuestion } from "../domain/session/exerciseRegistry.js";
import { useMasterySignals } from "./useMasterySignals.js";

const DEFAULT_FEEDBACK_DELAY_MS = 1200;

/** How a finished session went (060 US2): correct answers out of the session length. Timeouts count
 *  as not correct. Display only; scoring is unchanged. */
export interface SessionSummary {
  correct: number;
  total: number;
}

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
  score: ActivityScore | undefined;
  submitAnswer: (rawAnswer: number | string) => void;
  /** True after a timeout, until the child confirms they are still here. */
  awaitingPresence: boolean;
  /** Child confirmed presence after a timeout: moves on to the next question. */
  continueAfterTimeout: () => void;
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
  lang = "en",
}: {
  childId: string;
  /** Language of the answer text shown in feedback; defaults to English. */
  lang?: "en" | "fr";
  selections: PracticeSessionSelection[];
  onComplete: (summary: SessionSummary) => void;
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
  const correctCount = useRef(0);
  const summary = (): SessionSummary => ({ correct: correctCount.current, total: SESSION_LENGTH });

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

  // Timeout handling (contract rule 3): record the wrong-answer signal and show feedback, then
  // wait for the child to confirm they are still here (continueAfterTimeout) before advancing —
  // so an absent child doesn't burn through the whole session.
  useEffect(() => {
    if (!timedOut || state.feedback !== null || !question) return;

    const feedback = recordTimeout(childId, state, selections);
    setState((s) => ({ ...s, feedback }));
    setSignalVersion((v) => v + 1);
    // Deliberately scoped to [timedOut, state.feedback]: this effect only needs to fire on the
    // timeout transition, not on every state/selections/childId identity change.
  }, [timedOut, state.feedback]);

  function continueAfterTimeout() {
    if (!timedOut) return;
    setTimedOut(false);
    setSecondsRemaining(30);
    const { state: nextState } = advanceState(state);
    if (nextState === undefined) {
      onComplete(summary());
    } else {
      setState(nextState);
    }
  }

  function handleSubmitAnswer(rawAnswer: number | string) {
    if (state.feedback !== null || !question) return;

    const feedback = submitAnswer(childId, state, selections, rawAnswer);
    if (feedback.correct) correctCount.current += 1;
    setState((s) => ({ ...s, feedback }));
    setSignalVersion((v) => v + 1);
    setTimedOut(false);

    setTimeout(() => {
      setSecondsRemaining(30);
      const { state: nextState } = advanceState({ ...state, feedback });
      if (nextState === undefined) {
        onComplete(summary());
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
    // 054-per-activity-scores: the score shown is this activity's own, not the whole skill's.
    const defaultKey = exercises.find((e) => e.competencies.some((c) => c.id === exercise.competency.id))?.key;
    return computeActivityScore(readMasterySignals(childId), exercise.competency, exercise.key, {
      isDefaultActivity: exercise.key === defaultKey,
    });
  }, [question, selections, childId, signalVersion]);

  // The correct answer's display text — the raw value itself for an "equation" question, or the
  // matching option's label for a "choice" one (never a bare option id, hook contract).
  const localizedPresentation = question
    ? ((lang === "fr" ? question.presentationFr : undefined) ?? question.presentation)
    : undefined;
  const correctAnswerDisplay = question
    ? localizedPresentation?.kind === "choice"
      ? (localizedPresentation.options.find((o) => o.id === question.correctAnswer)?.label ??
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
    awaitingPresence: timedOut,
    continueAfterTimeout,
  };
}
