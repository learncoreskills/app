import {
  createMasterySignal,
  createSession,
  type AdditionSession,
  type Tier,
} from "@learncoreskills/mental-addition";
import { useState } from "react";

import { pluginRegistry } from "../registry.js";
import { appendMasterySignal } from "../storage/masterySignals.js";

const SESSION_LENGTH = 10;
const DEFAULT_FEEDBACK_DELAY_MS = 1200;

export interface PracticeSessionProps {
  childId: string;
  tier: Tier;
  onComplete: () => void;
  /** Overridable for tests — the real UI uses the default so feedback is visible before advancing. */
  feedbackDelayMs?: number;
}

export function PracticeSession({
  childId,
  tier,
  onComplete,
  feedbackDelayMs = DEFAULT_FEEDBACK_DELAY_MS,
}: PracticeSessionProps) {
  const [session] = useState<AdditionSession>(() => createSession(tier, Date.now()));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<{ correct: boolean; correctSum: number } | null>(null);
  const [questionStartedAt, setQuestionStartedAt] = useState(() => Date.now());

  const question = session.questions[currentIndex];
  const plugin = pluginRegistry.getPlugin("mental-addition");
  if (!question || !plugin) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (feedback !== null || !question || !plugin) return;

    const numericAnswer = Number(answer);
    const { correct } = plugin.validateAnswer(question, numericAnswer);
    const timeMs = Date.now() - questionStartedAt;

    appendMasterySignal(childId, createMasterySignal(question, correct, timeMs, Date.now()));
    setFeedback({ correct, correctSum: question.correctSum });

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
      <div className="equation-card">
        <p>
          {question.operandA} + {question.operandB} = ?
        </p>
      </div>
      <form onSubmit={handleSubmit} className="answer-form">
        <input
          type="number"
          aria-label="answer"
          className="text-input answer-input"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          disabled={feedback !== null}
        />
        <button type="submit" className="btn" disabled={feedback !== null}>
          <span aria-hidden="true">✅ </span>Submit
        </button>
      </form>
      {feedback !== null &&
        (feedback.correct ? (
          <p role="status" className="feedback-banner feedback-correct">
            <span aria-hidden="true">🎉 </span>Correct!
          </p>
        ) : (
          <p role="status" className="feedback-banner feedback-incorrect">
            <span aria-hidden="true">💛 </span>Not quite — the answer was {feedback.correctSum}.
          </p>
        ))}
    </div>
  );
}
