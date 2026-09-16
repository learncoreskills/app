import { beforeEach, describe, expect, it } from "vitest";

import { readMasterySignals } from "../../storage/masterySignals.js";
import {
  advanceState,
  recordTimeout,
  resolveExerciseForQuestion,
  submitAnswer,
  SESSION_LENGTH,
  type PracticeSessionState,
} from "./practiceSession.js";
import { composeMixedSession, type PracticeSessionSelection } from "./mixedSession.js";

beforeEach(() => {
  window.localStorage.clear();
});

function stateFor(selections: PracticeSessionSelection[], seed = 1): PracticeSessionState {
  return {
    session: composeMixedSession(selections, seed),
    currentIndex: 0,
    questionStartedAt: Date.now(),
    feedback: null,
  };
}

describe("submitAnswer", () => {
  it("records a 'correct' mastery signal and returns correct feedback for a right answer", () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const state = stateFor(selections);
    const question = state.session.questions[0]!;
    const correctAnswer = question.correctAnswer as number;

    const feedback = submitAnswer("alex", state, selections, correctAnswer);

    expect(feedback).toEqual({ correct: true, reason: "submission" });
    const signals = readMasterySignals("alex");
    expect(signals).toHaveLength(1);
    expect(signals[0]?.correct).toBe(true);
    expect(signals[0]?.endReason).toBe("correct");
  });

  it("records a 'wrong-answer' mastery signal and returns incorrect feedback for a wrong answer", () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const state = stateFor(selections);

    const feedback = submitAnswer("alex", state, selections, -999999);

    expect(feedback).toEqual({ correct: false, reason: "submission" });
    const signals = readMasterySignals("alex");
    expect(signals).toHaveLength(1);
    expect(signals[0]?.correct).toBe(false);
    expect(signals[0]?.endReason).toBe("wrong-answer");
  });

  it("attributes a mixed session's mastery signal to the question's own originating exercise by id prefix", () => {
    const selections: PracticeSessionSelection[] = [
      { exerciseKey: "addition", grade: 1 },
      { exerciseKey: "subtraction", grade: 1 },
    ];
    const state = stateFor(selections, 7);
    const question = state.session.questions[0]!;
    const exercise = resolveExerciseForQuestion(question.raw, selections);

    submitAnswer("alex", state, selections, question.correctAnswer);

    const signals = readMasterySignals("alex");
    expect(signals).toHaveLength(1);
    expect(signals[0]?.competencyId).toBe(exercise.competency.id);
  });
});

describe("recordTimeout", () => {
  it("records a 'timeout' mastery signal and returns incorrect timeout feedback", () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const state = stateFor(selections);

    const feedback = recordTimeout("alex", state, selections);

    expect(feedback).toEqual({ correct: false, reason: "timeout" });
    const signals = readMasterySignals("alex");
    expect(signals).toHaveLength(1);
    expect(signals[0]?.correct).toBe(false);
    expect(signals[0]?.endReason).toBe("timeout");
  });
});

describe("resolveExerciseForQuestion", () => {
  it("falls back to selections[0] when no selection's pluginId prefix matches the question id", () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const exercise = resolveExerciseForQuestion({ id: "no-such-plugin-prefix-123" }, selections);
    expect(exercise.key).toBe("addition");
  });
});

describe("advanceState", () => {
  it("advances currentIndex with a fresh countdown/questionStartedAt when not on the last question", () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const state = stateFor(selections);

    const { state: nextState } = advanceState(state);

    expect(nextState).toBeDefined();
    expect(nextState!.currentIndex).toBe(1);
    expect(nextState!.feedback).toBeNull();
  });

  it("signals completion (undefined state) when advancing past the last question", () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const state: PracticeSessionState = {
      ...stateFor(selections),
      currentIndex: SESSION_LENGTH - 1,
    };

    const { state: nextState } = advanceState(state);

    expect(nextState).toBeUndefined();
  });
});
