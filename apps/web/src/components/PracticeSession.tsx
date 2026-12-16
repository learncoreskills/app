import { useState } from "react";

import type { SignalItem } from "@learncoreskills/child-export";

import { ActivityStage, sceneFeedbackHoldMs } from "../activity-engine/index.js";
import type { NormalizedQuestion } from "../domain/session/exerciseRegistry.js";
import { useItemSignals } from "../hooks/useItemSignals.js";
import { usePracticeSession, type SessionSummary } from "../hooks/usePracticeSession.js";
import { resolveContent } from "../i18n/contentStrings.js";
import type { ParamKey, ParamsByKey } from "../i18n/strings.js";
import { resolveExerciseForQuestion } from "../domain/session/practiceSession.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { useReportOutcome } from "./atlas/WorldStage.js";
import { statusText } from "./SyllabusView.js";
import type { PracticeSessionSelection } from "../domain/session/mixedSession.js";

export interface PracticeSessionProps {
  childId: string;
  /** One or more checked operations, each at its own grade (data-model.md §3). */
  selections: PracticeSessionSelection[];
  /** Called once with how the session went; the caller decides what to show next (060 US2). */
  onComplete: (summary: SessionSummary) => void;
  /** Overridable for tests — the real UI uses the default so feedback is visible before advancing. */
  feedbackDelayMs?: number;
}

const DEFAULT_FEEDBACK_DELAY_MS = 1200;

/** What the opt-in signals keep about a question: enough to regenerate it, nothing about the child. */
function toSignalItem(question: NormalizedQuestion, selections: PracticeSessionSelection[]): SignalItem {
  const exercise = resolveExerciseForQuestion(question.raw, selections);
  const seed = /-(\d+)$/.exec(question.id)?.[1];
  return {
    itemId: question.id,
    seed: seed === undefined ? null : Number(seed),
    level: String(question.grade),
    activityId: exercise.pluginId,
    competencyId: (question.raw as { competencyId?: string }).competencyId ?? exercise.competency.id,
  };
}

export function PracticeSession({
  childId,
  selections,
  onComplete,
  feedbackDelayMs,
}: PracticeSessionProps) {
  const [answer, setAnswer] = useState("");
  // The option id last picked, so a wrong pick can show that option's own feedback line.
  const [pickedId, setPickedId] = useState<string | null>(null);
  const { t, lang } = useTranslation();
  const {
    question,
    exerciseLabel,
    currentIndex,
    sessionLength,
    secondsRemaining,
    feedback,
    correctAnswerDisplay,
    score,
    submitAnswer,
    awaitingPresence,
    continueAfterTimeout,
  } = usePracticeSession({
    childId,
    selections,
    onComplete,
    lang,
    feedbackDelayMs: feedbackDelayMs ?? DEFAULT_FEEDBACK_DELAY_MS,
    // Unless a caller pins the delay (tests), give an answer animation time to play out (049).
    ...(feedbackDelayMs === undefined && {
      feedbackDelayFor: (q: NormalizedQuestion) => sceneFeedbackHoldMs(q.presentation),
    }),
  });

  useReportOutcome(feedback === null ? null : feedback.correct ? "correct" : "wrong");
  const signals = useItemSignals(childId, question && toSignalItem(question, selections), feedback !== null);

  if (!question) return null;

  function handleEquationSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitAnswer(Number(answer));
    setAnswer("");
  }

  function handleChoiceSubmit(optionId: string) {
    setPickedId(optionId);
    submitAnswer(optionId);
    setAnswer("");
  }

  const presentation = (lang === "fr" ? question.presentationFr : undefined) ?? question.presentation;
  const exerciseKey = resolveExerciseForQuestion(question.raw, selections).key;
  const localizedLabel = resolveContent(`exercise.${exerciseKey}.label`, lang, exerciseLabel);
  // Per-option wrong-answer feedback (an i18n key by option id on the raw question), if the bank has one.
  const optionFeedbackKey =
    feedback !== null && !feedback.correct && feedback.reason === "submission" && pickedId !== null
      ? (question.raw as { feedback?: Record<string, string> }).feedback?.[pickedId]
      : undefined;
  const optionLabel = (id: string | number | null) =>
    presentation.kind === "choice" ? presentation.options.find((o) => o.id === id)?.label : undefined;
  const progressPercent =(currentIndex / sessionLength) * 100;
  const timeoutPercent = (secondsRemaining / 30) * 100;

  return (
    <div className="card">
      <div className="session-bar">
        <p className="session-count">{t("practiceSession.progressLabel", { current: currentIndex + 1, total: sessionLength })}</p>
        <p
          className={`countdown-text session-timer${secondsRemaining <= 10 ? " session-timer--low" : ""}`}
          aria-label={t("practiceSession.secondsRemainingAriaLabel", { seconds: secondsRemaining })}
        >
          <span aria-hidden="true">⏱️ </span>
          {secondsRemaining}s
        </p>
      </div>
      <div className="progress-track" aria-hidden="true">
        <span className="progress-fill" style={{ width: `${progressPercent}%` }} />
      </div>
      <div className="countdown-gauge session-gauge" aria-hidden="true">
        <span className="countdown-fill" style={{ width: `${timeoutPercent}%` }} />
      </div>
      <p className="question-topic-indicator">
        {localizedLabel} · {t("practiceSession.gradeIndicator", { grade: String(question.grade) })}
        {score !== undefined && (
          <span
            className={`practice-session-status practice-session-status-${score.status === "passed" ? "passed" : "not-yet"}`}
          >
            {" "}
            {statusText(score.status === "passed" ? "Passed" : "Not yet", lang)}{" "}
            {t("syllabusView.scoreFraction", { correct: score.correct, total: score.total })}
          </span>
        )}
      </p>
      <ActivityStage
        questionId={question.id}
        presentation={presentation}
        outcome={feedback === null ? "pending" : feedback.correct ? "correct" : "wrong"}
        onAnswer={handleChoiceSubmit}
        correctAnswer={question.correctAnswer}
      >
        {presentation.kind === "equation" ? (
          <form onSubmit={handleEquationSubmit} className="answer-form">
            <input
              type="number"
              aria-label={t("practiceSession.answerAriaLabel")}
              className="text-input answer-input"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={feedback !== null}
            />
            <button type="submit" className="btn" disabled={feedback !== null || !answer}>
              <span aria-hidden="true">✅ </span>
              {t("practiceSession.submit")}
            </button>
          </form>
        ) : (
          <div className="choice-options" role="group" aria-label={t("practiceSession.answerOptionsAriaLabel")}>
            {presentation.options.map((option) => (
              <button
                key={option.id}
                type="button"
                className="btn choice-option"
                disabled={feedback !== null}
                onClick={() => handleChoiceSubmit(option.id)}
              >
                {option.icon && (
                  <span className="choice-option-icon" aria-hidden="true">
                    {option.icon}{" "}
                  </span>
                )}
                {option.label}
              </button>
            ))}
          </div>
        )}
      </ActivityStage>
      {feedback !== null &&
        (feedback.correct ? (
          <p role="status" className="feedback-banner feedback-correct">
            <span aria-hidden="true">🎉 </span>
            {t("practiceSession.correctFeedback")}
          </p>
        ) : feedback.reason === "timeout" ? null : (
          <p role="status" className="feedback-banner feedback-incorrect">
            <span aria-hidden="true">💛 </span>
            {t("practiceSession.incorrectFeedback", { correctAnswer: correctAnswerDisplay })}
          </p>
        ))}
      {optionFeedbackKey !== undefined && (
        <p role="status" className="feedback-banner feedback-incorrect option-feedback">
          {t(optionFeedbackKey as ParamKey, {
            picked: Number(optionLabel(pickedId)),
            target: Number(optionLabel(question.correctAnswer)),
          } as ParamsByKey[ParamKey])}
        </p>
      )}
      {signals.enabled && (
        <p className="confusing-row">
          <button type="button" className="btn btn-ghost confusing-button" disabled={signals.marked} onClick={signals.mark}>
            <span aria-hidden="true">🤔 </span>
            {t(signals.marked ? "confusing.thanks" : "confusing.button")}
          </button>
        </p>
      )}
      {(awaitingPresence || feedback?.reason === "timeout") && (
        <div className="session-popup-backdrop">
          <div
            className="session-popup"
            {...(awaitingPresence
              ? { role: "alertdialog", "aria-modal": true, "aria-label": t("practiceSession.stillHerePrompt") }
              : { role: "status" })}
          >
            <span className="session-popup-icon" aria-hidden="true">
              ⏱️
            </span>
            {feedback?.reason === "timeout" && <p className="session-popup-answer">{t("practiceSession.timeoutFeedback", { correctAnswer: correctAnswerDisplay })}</p>}
            {awaitingPresence && (
              <>
                <p className="session-popup-text">{t("practiceSession.stillHerePrompt")}</p>
                <button type="button" className="btn session-popup-button" autoFocus onClick={continueAfterTimeout}>
                  {t("practiceSession.stillHereButton")}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
