import { getRecentAnswers } from "@learncoreskills/progress-store";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getExerciseByKey } from "../domain/session/exerciseRegistry.js";
import type { PracticeSessionSelection } from "../domain/session/mixedSession.js";
import { usePracticeSession } from "./usePracticeSession.js";

beforeEach(() => {
  window.localStorage.clear();
});

const additionSubjectId = () => getExerciseByKey("addition").competency.subjectId;

// submitAnswer persists via progress-store's recordAnswer fire-and-forget (FR-015) — tests await
// one microtask turn so the write lands before asserting against it.
function flushMicrotasks(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("usePracticeSession", () => {
  it("composes exactly one session on mount, returning the first question at index 0", () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const { result } = renderHook(() =>
      usePracticeSession({ childId: "alex", selections, onComplete: vi.fn(), feedbackDelayMs: 0 }),
    );

    expect(result.current.currentIndex).toBe(0);
    expect(result.current.sessionLength).toBe(10);
    expect(result.current.question).toBeDefined();
    expect(result.current.feedback).toBeNull();
  });

  it("counts down secondsRemaining as wall-clock time advances", async () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const { result } = renderHook(() =>
      usePracticeSession({ childId: "alex", selections, onComplete: vi.fn(), feedbackDelayMs: 0 }),
    );

    expect(result.current.secondsRemaining).toBe(30);
    await waitFor(() => expect(result.current.secondsRemaining).toBeLessThan(30), { timeout: 2000 });
  });

  it("submitAnswer sets feedback, then after feedbackDelayMs clears it and advances to the next question", async () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const { result } = renderHook(() =>
      usePracticeSession({
        childId: "hook-advance-child",
        selections,
        onComplete: vi.fn(),
        feedbackDelayMs: 20,
      }),
    );

    const correctAnswer = result.current.question!.correctAnswer as number;
    act(() => {
      result.current.submitAnswer(correctAnswer);
    });

    expect(result.current.feedback).toEqual({ correct: true, reason: "submission" });

    await waitFor(() => expect(result.current.currentIndex).toBe(1));
    expect(result.current.feedback).toBeNull();
    await flushMicrotasks();
    expect(await getRecentAnswers("hook-advance-child", additionSubjectId())).toHaveLength(1);
  });

  it("fires onComplete after the last question is answered instead of advancing further", async () => {
    const onComplete = vi.fn();
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const { result } = renderHook(() =>
      usePracticeSession({ childId: "alex", selections, onComplete, feedbackDelayMs: 0 }),
    );

    for (let i = 0; i < 10; i++) {
      const answer = result.current.question!.correctAnswer as number;
      act(() => {
        result.current.submitAnswer(answer);
      });
      if (i < 9) {
        await waitFor(() => expect(result.current.currentIndex).toBe(i + 1));
      }
    }

    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
  });

  it("submitAnswer is a no-op while feedback is already showing", async () => {
    const selections: PracticeSessionSelection[] = [{ exerciseKey: "addition", grade: 1 }];
    const { result } = renderHook(() =>
      usePracticeSession({
        childId: "hook-noop-child",
        selections,
        onComplete: vi.fn(),
        feedbackDelayMs: 100,
      }),
    );

    const correctAnswer = result.current.question!.correctAnswer as number;
    act(() => {
      result.current.submitAnswer(correctAnswer);
    });
    act(() => {
      result.current.submitAnswer(correctAnswer);
    });

    await flushMicrotasks();
    expect(await getRecentAnswers("hook-noop-child", additionSubjectId())).toHaveLength(1);
  });
});
