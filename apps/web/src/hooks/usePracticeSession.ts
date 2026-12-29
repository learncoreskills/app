import { useEffect, useMemo, useRef, useState } from "react";

import { computeActivityScore, scoreRound, type ActivityScore } from "@learncoreskills/mastery-engine";
import type { ActivityResultItem } from "@learncoreskills/subject-contract";

import {
  advanceState,
  QUESTION_TIMEOUT_MS,
  recordTimeout,
  resolveExerciseForQuestion,
  submitAnswer,
  type PracticeSessionFeedback,
  type PracticeSessionState,
} from "../domain/session/practiceSession.js";
import {
  composeMixedSession,
  type PracticeSessionSelection,
} from "../domain/session/mixedSession.js";
import { exercises, type NormalizedQuestion, type NormalizedSession } from "../domain/session/exerciseRegistry.js";
import { useMasterySignals } from "./useMasterySignals.js";

const DEFAULT_FEEDBACK_DELAY_MS = 1200;
const QUESTION_SECONDS = QUESTION_TIMEOUT_MS / 1000;

/** How a finished session went (060 US2): correct answers out of the session length. Timeouts count
 *  as not correct. Display only; scoring is unchanged. */
export interface SessionSummary {
  correct: number;
  total: number;
}

/** One answered question of the session: which activity it came from and how it went. */
export interface QuestionResult {
  exerciseKey: string;
  correct: boolean;
  item: ActivityResultItem;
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
  /** After a wrong answer with `waitAfterWrong`: moves on to the next question. */
  next: () => void;
  /** Swaps the current, unanswered question for a new one of the same activity. False when there is none. */
  swapQuestion: () => boolean;
  /** Gives the current question more time (timed sessions). */
  addSeconds: (seconds: number) => void;
  /** A creature helped with the current question: a right answer to it no longer counts as mastered. */
  markHelped: () => void;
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
  timed = true,
  waitAfterWrong = false,
  session,
}: {
  childId: string;
  /** Language of the answer text shown in feedback; defaults to English. */
  lang?: "en" | "fr";
  selections: PracticeSessionSelection[];
  /** The second argument says how each question went, in order (095, for reviews by topic). */
  onComplete: (summary: SessionSummary, results: QuestionResult[]) => void;
  feedbackDelayMs?: number;
  /** Per-question minimum feedback time, e.g. so an answer animation can finish (049). */
  feedbackDelayFor?: (question: NormalizedQuestion) => number;
  /** False: no countdown and no timeout. */
  timed?: boolean;
  /** True: a wrong answer stays on screen until `next()` is called, however long that takes. */
  waitAfterWrong?: boolean;
  /** Questions composed by the caller (a review); otherwise ten from `selections`. */
  session?: NormalizedSession;
}): UsePracticeSessionResult {
  const [state, setState] = useState<PracticeSessionState>(() => ({
    session: session ?? composeMixedSession(selections, Date.now()),
    currentIndex: 0,
    questionStartedAt: Date.now(),
    feedback: null,
  }));
  const [secondsRemaining, setSecondsRemaining] = useState(QUESTION_SECONDS);
  const bonusMs = useRef(0);
  const [timedOut, setTimedOut] = useState(false);
  const [signalVersion, setSignalVersion] = useState(0);
  const readMasterySignals = useMasterySignals();
  const results = useRef<QuestionResult[]>([]);
  const helpedIndex = useRef(-1);
  const help = () => (helpedIndex.current === state.currentIndex ? "power" : "none");
  const total = state.session.questions.length;
  const finish = () => {
    const { correct } = scoreRound(results.current.map((r) => r.item));
    onComplete({ correct, total }, results.current);
  };
  // One answer, one step: leaving the page or a second tap must not advance a question that is already gone.
  const pendingAdvance = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(pendingAdvance.current), []);

  const question = state.session.questions[state.currentIndex];
  const feedbackDelay =
    question && feedbackDelayFor
      ? Math.max(feedbackDelayMs, feedbackDelayFor(question))
      : feedbackDelayMs;

  // Per-question 100ms countdown tick, independent of React re-render timing (contract rule 2).
  useEffect(() => {
    if (!timed || state.feedback !== null || timedOut || !question) return;

    const startTime = state.questionStartedAt;
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, QUESTION_SECONDS + bonusMs.current / 1000 - Math.floor(elapsed / 1000));
      setSecondsRemaining(remaining);

      if (elapsed >= QUESTION_TIMEOUT_MS + bonusMs.current) {
        clearInterval(interval);
        setTimedOut(true);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [timed, state.feedback, state.questionStartedAt, timedOut, question]);

  // Timeout handling (contract rule 3): record the wrong-answer signal and show feedback, then
  // wait for the child to confirm they are still here (continueAfterTimeout) before advancing —
  // so an absent child doesn't burn through the whole session.
  useEffect(() => {
    if (!timedOut || state.feedback !== null || !question) return;

    const { feedback, item } = recordTimeout(childId, state, selections, help());
    noteResult(question, item);
    setState((s) => ({ ...s, feedback }));
    setSignalVersion((v) => v + 1);
    // Deliberately scoped to [timedOut, state.feedback]: this effect only needs to fire on the
    // timeout transition, not on every state/selections/childId identity change.
  }, [timedOut, state.feedback]);

  function noteResult(q: NormalizedQuestion, item: ActivityResultItem): void {
    results.current = [...results.current, { exerciseKey: resolveExerciseForQuestion(q.raw, selections).key, correct: item.correct, item }];
  }

  function advance(from: PracticeSessionState): void {
    setSecondsRemaining(QUESTION_SECONDS);
    bonusMs.current = 0;
    const { state: nextState } = advanceState(from);
    if (nextState === undefined) finish();
    else setState(nextState);
  }

  function continueAfterTimeout() {
    if (!timedOut) return;
    setTimedOut(false);
    advance(state);
  }

  function handleSubmitAnswer(rawAnswer: number | string) {
    if (state.feedback !== null || !question) return;

    const { feedback, item } = submitAnswer(childId, state, selections, rawAnswer, help());
    noteResult(question, item);
    setState((s) => ({ ...s, feedback }));
    setSignalVersion((v) => v + 1);
    setTimedOut(false);
    if (waitAfterWrong && !feedback.correct) return;

    pendingAdvance.current = window.setTimeout(() => advance({ ...state, feedback }), feedbackDelay);
  }

  function next() {
    if (!waitAfterWrong || timedOut || state.feedback === null || state.feedback.correct) return;
    advance(state);
  }

  function swapQuestion(): boolean {
    if (state.feedback !== null || !question) return false;
    const exercise = resolveExerciseForQuestion(question.raw, selections);
    const used = new Set(state.session.questions.map((q) => q.id));
    const looks = (q: NormalizedQuestion) => JSON.stringify(q.presentation);
    const fresh = exercise
      .createSession(question.grade, Date.now() % 2147483647)
      .questions.find((q) => !used.has(q.id) && looks(q) !== looks(question));
    if (fresh === undefined) return false;
    bonusMs.current = 0;
    setSecondsRemaining(QUESTION_SECONDS);
    setState((s) => ({
      ...s,
      session: { ...s.session, questions: s.session.questions.map((q, i) => (i === s.currentIndex ? fresh : q)) },
      questionStartedAt: Date.now(),
    }));
    return true;
  }

  function addSeconds(seconds: number): void {
    bonusMs.current += seconds * 1000;
    setSecondsRemaining((s) => s + seconds);
  }

  const exerciseLabel = question ? resolveExerciseForQuestion(question.raw, selections).label : "";

  // Recomputed whenever signalVersion bumps (every submitAnswer/recordTimeout call persists a new
  // signal synchronously, into the progress cache), so the displayed
  // score stays live within the session (048-syllabus-progress-score FR-006).
  const score = useMemo(() => {
    if (!question) return undefined;
    const exercise = resolveExerciseForQuestion(question.raw, selections);
    // 054-per-activity-scores: the score shown is this activity's own, not the whole skill's.
    const defaultKey = exercises.find((e) => e.competencies.some((c) => c.id === exercise.competency.id))?.key;
    return computeActivityScore(readMasterySignals(childId), exercise.competency, exercise.key, {
      isDefaultActivity: exercise.key === defaultKey,
    });
  }, [question, selections, childId, signalVersion, readMasterySignals]);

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
    sessionLength: total,
    secondsRemaining,
    feedback: state.feedback,
    correctAnswerDisplay,
    score,
    submitAnswer: handleSubmitAnswer,
    awaitingPresence: timedOut,
    continueAfterTimeout,
    next,
    swapQuestion,
    addSeconds,
    markHelped: () => {
      helpedIndex.current = state.currentIndex;
    },
  };
}
