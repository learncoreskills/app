import { useState } from "react";

import { usePracticeSession } from "../hooks/usePracticeSession.js";
import type { PracticeSessionSelection } from "../domain/session/mixedSession.js";

export interface PracticeSessionProps {
  childId: string;
  /** One or more checked operations, each at its own grade (data-model.md §3). */
  selections: PracticeSessionSelection[];
  onComplete: () => void;
  /** Overridable for tests — the real UI uses the default so feedback is visible before advancing. */
  feedbackDelayMs?: number;
}

const DEFAULT_FEEDBACK_DELAY_MS = 1200;

export function PracticeSession({
  childId,
  selections,
  onComplete,
  feedbackDelayMs = DEFAULT_FEEDBACK_DELAY_MS,
}: PracticeSessionProps) {
  const [answer, setAnswer] = useState("");
  const {
    question,
    exerciseLabel,
    currentIndex,
    sessionLength,
    secondsRemaining,
    feedback,
    correctAnswerDisplay,
    submitAnswer,
  } = usePracticeSession({ childId, selections, onComplete, feedbackDelayMs });

  if (!question) return null;

  function handleEquationSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitAnswer(Number(answer));
    setAnswer("");
  }

  function handleChoiceSubmit(optionId: string) {
    submitAnswer(optionId);
    setAnswer("");
  }

  const progressPercent = (currentIndex / sessionLength) * 100;
  const timeoutPercent = (secondsRemaining / 30) * 100;

  return (
    <div className="card">
      <div className="session-progress">
        <p>
          Question {currentIndex + 1} of {sessionLength}
        </p>
      </div>
      <div className="progress-track" aria-hidden="true">
        <span className="progress-fill" style={{ width: `${progressPercent}%` }} />
      </div>
      <div className="countdown-container">
        <div className="countdown-gauge" aria-hidden="true">
          <span className="countdown-fill" style={{ width: `${timeoutPercent}%` }} />
        </div>
        <p className="countdown-text" aria-label={`${secondsRemaining} seconds remaining`}>
          {secondsRemaining}s
        </p>
      </div>
      <p className="question-topic-indicator">
        {exerciseLabel} · {question.grade === "P" ? "P" : `Grade ${question.grade}`}
      </p>
      {question.presentation.kind === "equation" ? (
        <>
          <div className="equation-card">
            <p>{question.presentation.equation} = ?</p>
          </div>
          <form onSubmit={handleEquationSubmit} className="answer-form">
            <input
              type="number"
              aria-label="answer"
              className="text-input answer-input"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={feedback !== null}
            />
            <button type="submit" className="btn" disabled={feedback !== null || !answer}>
              <span aria-hidden="true">✅ </span>Submit
            </button>
          </form>
        </>
      ) : (
        <div className="choice-card">
          <p>{question.presentation.prompt}</p>
          <div className="choice-options" role="group" aria-label="answer options">
            {question.presentation.options.map((option) => (
              <button
                key={option.id}
                type="button"
                className="btn choice-option"
                disabled={feedback !== null}
                onClick={() => handleChoiceSubmit(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {feedback !== null &&
        (feedback.correct ? (
          <p role="status" className="feedback-banner feedback-correct">
            <span aria-hidden="true">🎉 </span>Correct!
          </p>
        ) : feedback.reason === "timeout" ? (
          <p role="status" className="feedback-banner feedback-incorrect">
            <span aria-hidden="true">⏱️ </span>Time&apos;s up! The answer was {correctAnswerDisplay}.
          </p>
        ) : (
          <p role="status" className="feedback-banner feedback-incorrect">
            <span aria-hidden="true">💛 </span>Not quite — the answer was {correctAnswerDisplay}.
          </p>
        ))}
    </div>
  );
}
