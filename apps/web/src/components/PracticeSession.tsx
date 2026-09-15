import type { Question } from "@learncoreskills/plugin-engine";
import { useState } from "react";

import { getExerciseByKey, type NormalizedSession, type Tier } from "../exercises.js";
import { pluginRegistry } from "../registry.js";
import { appendMasterySignal } from "../storage/masterySignals.js";

const SESSION_LENGTH = 10;
const DEFAULT_FEEDBACK_DELAY_MS = 1200;

export interface PracticeSessionProps {
  childId: string;
  tier: Tier;
  onComplete: () => void;
  /** Which operation to practice — defaults to addition, matching the app's original behavior. */
  exerciseKey?: string;
  /** Overridable for tests — the real UI uses the default so feedback is visible before advancing. */
  feedbackDelayMs?: number;
}

export function PracticeSession({
  childId,
  tier,
  onComplete,
  exerciseKey = "addition",
  feedbackDelayMs = DEFAULT_FEEDBACK_DELAY_MS,
}: PracticeSessionProps) {
  const exercise = getExerciseByKey(exerciseKey);
  const [session] = useState<NormalizedSession>(() => exercise.createSession(tier, Date.now()));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<{ correct: boolean; correctAnswer: number } | null>(null);
  const [questionStartedAt, setQuestionStartedAt] = useState(() => Date.now());

  const question = session.questions[currentIndex];
  const plugin = pluginRegistry.getPlugin(exercise.pluginId);
  if (!question || !plugin) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (feedback !== null || !question || !plugin) return;

    const numericAnswer = Number(answer);
    const { correct } = plugin.validateAnswer(question.raw as Question, numericAnswer);
    const timeMs = Date.now() - questionStartedAt;

    appendMasterySignal(
      childId,
      exercise.createMasterySignal(question.raw, correct, timeMs, Date.now()),
    );
    setFeedback({ correct, correctAnswer: question.correctAnswer });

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
        <p>{question.equation} = ?</p>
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
            <span aria-hidden="true">💛 </span>Not quite — the answer was {feedback.correctAnswer}.
          </p>
        ))}
    </div>
  );
}
