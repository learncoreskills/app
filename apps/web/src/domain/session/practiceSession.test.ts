import { getRecentAnswers } from "@learncoreskills/progress-store";
import { beforeEach, describe, expect, it } from "vitest";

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

// submitAnswer/recordTimeout persist via progress-store's recordAnswer fire-and-forget (never
// blocks the practice loop, FR-015) — tests await one microtask turn so the write lands before
// asserting against it.
function flushMicrotasks(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function stateFor(selections: PracticeSessionSelection[], seed = 1): PracticeSessionState {
  return {
    session: composeMixedSession(selections, seed),
    currentIndex: 0,
    questionStartedAt: Date.now(),
    feedback: null,
  };
}

describe("submitAnswer", () => {
  it("records a 'correct' mastery signal and returns correct feedback for a right answer", async () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const state = stateFor(selections);
    const question = state.session.questions[0]!;
    const correctAnswer = question.correctAnswer as number;
    const exercise = resolveExerciseForQuestion(question.raw, selections);

    const { feedback } = submitAnswer("submit-correct-child", state, selections, correctAnswer);
    await flushMicrotasks();

    expect(feedback).toEqual({ correct: true, reason: "submission" });
    const answers = await getRecentAnswers("submit-correct-child", exercise.competency.subjectId);
    expect(answers).toHaveLength(1);
    expect(answers[0]?.correct).toBe(true);
  });

  it("records a 'wrong-answer' mastery signal and returns incorrect feedback for a wrong answer", async () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const state = stateFor(selections);
    const question = state.session.questions[0]!;
    const exercise = resolveExerciseForQuestion(question.raw, selections);

    const { feedback } = submitAnswer("submit-wrong-child", state, selections, -999999);
    await flushMicrotasks();

    expect(feedback).toEqual({ correct: false, reason: "submission" });
    const answers = await getRecentAnswers("submit-wrong-child", exercise.competency.subjectId);
    expect(answers).toHaveLength(1);
    expect(answers[0]?.correct).toBe(false);
    expect(answers[0]?.submittedAnswer).toBe(-999999);
  });

  it("attributes a mixed session's mastery signal to the question's own originating exercise by id prefix", async () => {
    const selections: PracticeSessionSelection[] = [
      { exerciseKey: "addition", grade: 1 },
      { exerciseKey: "subtraction", grade: 1 },
    ];
    const state = stateFor(selections, 7);
    const question = state.session.questions[0]!;
    const exercise = resolveExerciseForQuestion(question.raw, selections);

    submitAnswer("submit-mixed-child", state, selections, question.correctAnswer);
    await flushMicrotasks();

    const answers = await getRecentAnswers("submit-mixed-child", exercise.competency.subjectId);
    expect(answers).toHaveLength(1);
    expect(answers[0]?.competencyId).toBe(exercise.competency.id);
  });
});

describe("help from a creature (096 W3)", () => {
  it("is told as right, but does not count towards progress", async () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const state = stateFor(selections);
    const question = state.session.questions[0]!;
    const exercise = resolveExerciseForQuestion(question.raw, selections);

    const { feedback, item } = submitAnswer("helped-child", state, selections, question.correctAnswer, "power");
    await flushMicrotasks();

    expect(feedback).toEqual({ correct: true, reason: "submission" });
    expect(item).toMatchObject({ correct: true, help: "power", attempts: 1 });
    const answers = await getRecentAnswers("helped-child", exercise.competency.subjectId);
    expect(answers[0]).toMatchObject({ correct: false, help: "power", submittedAnswer: question.correctAnswer });
  });
});

describe("recordTimeout", () => {
  it("records a 'timeout' mastery signal and returns incorrect timeout feedback", async () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const state = stateFor(selections);
    const question = state.session.questions[0]!;
    const exercise = resolveExerciseForQuestion(question.raw, selections);

    const { feedback } = recordTimeout("timeout-child", state, selections);
    await flushMicrotasks();

    expect(feedback).toEqual({ correct: false, reason: "timeout" });
    const answers = await getRecentAnswers("timeout-child", exercise.competency.subjectId);
    expect(answers).toHaveLength(1);
    expect(answers[0]?.correct).toBe(false);
    expect(answers[0]?.submittedAnswer).toBe("");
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
