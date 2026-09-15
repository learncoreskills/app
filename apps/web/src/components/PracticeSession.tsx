import type { Question } from "@learncoreskills/plugin-engine";
import { useState } from "react";

import { getExerciseByKey, type NormalizedSession } from "../exercises.js";
import { composeMixedSession, type PracticeSessionSelection } from "../mixedSession.js";
import { pluginRegistry } from "../registry.js";
import { appendMasterySignal } from "../storage/masterySignals.js";

const SESSION_LENGTH = 10;
const DEFAULT_FEEDBACK_DELAY_MS = 1200;

export interface PracticeSessionProps {
  childId: string;
  /** One or more checked operations, each at its own grade (data-model.md §3). */
  selections: PracticeSessionSelection[];
  onComplete: () => void;
  /** Overridable for tests — the real UI uses the default so feedback is visible before advancing. */
  feedbackDelayMs?: number;
}

export function PracticeSession({
  childId,
  selections,
  onComplete,
  feedbackDelayMs = DEFAULT_FEEDBACK_DELAY_MS,
}: PracticeSessionProps) {
  const [session] = useState<NormalizedSession>(() => composeMixedSession(selections, Date.now()));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<{ correct: boolean } | null>(null);
  const [questionStartedAt, setQuestionStartedAt] = useState(() => Date.now());

  const question = session.questions[currentIndex];
  if (!question) return null;

  // A mixed session's questions can come from different operations — route each one back to its
  // own exercise's plugin/createMasterySignal (data-model.md §3) by matching the question's own
  // id prefix (every exercise package ids its questions `${pluginId}-...`) rather than assuming a
  // single fixed exercise for the whole session.
  const questionId = (question.raw as { id: string }).id;
  const selection = selections.find((s) =>
    questionId.startsWith(`${getExerciseByKey(s.exerciseKey).pluginId}-`),
  );
  const exercise = getExerciseByKey((selection ?? selections[0]!).exerciseKey);
  const plugin = pluginRegistry.getPlugin(exercise.pluginId);
  if (!plugin) return null;

  // The correct answer's display text — the raw value itself for an "equation" question, or the
  // matching option's label for a "choice" one (never a bare option id, contracts/
  // question-presentation.contract.md rule 3).
  const correctAnswerDisplay =
    question.presentation.kind === "choice"
      ? (question.presentation.options.find((o) => o.id === question.correctAnswer)?.label ??
        String(question.correctAnswer))
      : String(question.correctAnswer);

  function submitAnswer(rawAnswer: number | string) {
    if (feedback !== null || !question || !plugin) return;

    const { correct } = plugin.validateAnswer(question.raw as Question, rawAnswer);
    const timeMs = Date.now() - questionStartedAt;

    appendMasterySignal(
      childId,
      exercise.createMasterySignal(question.raw, correct, timeMs, Date.now()),
    );
    setFeedback({ correct });

    setTimeout(() => {
      setFeedback(null);
      setAnswer("");
      if (currentIndex + 1 >= SESSION_LENGTH) {
        onComplete();
      } else {
        setCurrentIndex((i) => i + 1);
        setQuestionStartedAt(Date.now());
      }
    }, feedbackDelayMs);
  }

  function handleEquationSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitAnswer(Number(answer));
  }

  const progressPercent = (currentIndex / SESSION_LENGTH) * 100;

  return (
    <div className="card">
      <div className="session-progress">
        <p>
          Question {currentIndex + 1} of {SESSION_LENGTH}
        </p>
      </div>
      <div className="progress-track" aria-hidden="true">
        <span className="progress-fill" style={{ width: `${progressPercent}%` }} />
      </div>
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
                onClick={() => submitAnswer(option.id)}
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
        ) : (
          <p role="status" className="feedback-banner feedback-incorrect">
            <span aria-hidden="true">💛 </span>Not quite — the answer was {correctAnswerDisplay}.
          </p>
        ))}
    </div>
  );
}
