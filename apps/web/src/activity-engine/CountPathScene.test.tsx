import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { QuestionPresentation } from "../domain/session/exerciseRegistry.js";
import { ActivityStage } from "./ActivityStage.js";
import { COUNT_PATH_HOP_MS, sceneFeedbackHoldMs } from "./sceneTiming.js";
import type { SceneOutcome } from "./sceneTypes.js";
import { findFlaw } from "./scenes/CountPathScene.js";

const presentation: QuestionPresentation = {
  kind: "choice",
  prompt: "Count to 4. Which counting is right?",
  options: [
    { id: "a", label: "1 2 4" },
    { id: "b", label: "1 2 3 4" },
    { id: "c", label: "1 2 2 3 4" },
  ],
  scene: {
    type: "count-path",
    paths: [
      { optionId: "a", numbers: [1, 2, 4] },
      { optionId: "b", numbers: [1, 2, 3, 4] },
      { optionId: "c", numbers: [1, 2, 2, 3, 4] },
    ],
  },
};

function stage(outcome: SceneOutcome, onAnswer?: (a: string) => void) {
  return (
    <ActivityStage
      questionId="q1"
      presentation={presentation}
      outcome={outcome}
      correctAnswer="b"
      {...(onAnswer && { onAnswer })}
    >
      <button type="button">default option</button>
    </ActivityStage>
  );
}

function allowMotion() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
}

const lane = (name: string) => screen.getByRole("button", { name });
const litCount = (el: HTMLElement) => el.querySelectorAll(".cp-pad--lit").length;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("findFlaw", () => {
  it("finds where and how a counting goes wrong", () => {
    expect(findFlaw([1, 2, 3, 4])).toBeNull();
    expect(findFlaw([1, 2, 4, 5])).toEqual({ index: 2, kind: "skip" });
    expect(findFlaw([1, 2, 2, 3])).toEqual({ index: 2, kind: "repeat" });
    expect(findFlaw([1, 3, 2, 4])).toEqual({ index: 1, kind: "swap" });
  });
});

describe("count-path scene", () => {
  it("shows one tappable lane per counting, with a pad per number, instead of the default buttons", () => {
    render(stage("pending", vi.fn()));
    expect(screen.getByText("Count to 4. Which counting is right?")).toBeInTheDocument();
    expect(lane("1, 2, 3, 4").querySelectorAll(".cp-pad")).toHaveLength(4);
    expect(lane("1, 2, 2, 3, 4").querySelectorAll(".cp-pad")).toHaveLength(5);
    expect(lane("1, 2, 4").querySelectorAll(".cp-dot")).toHaveLength(7);
    expect(screen.queryByRole("button", { name: "default option" })).not.toBeInTheDocument();
  });

  it("answers with the tapped lane, once", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    render(stage("pending", onAnswer));
    await user.click(lane("1, 2, 4"));
    await user.click(lane("1, 2, 3, 4"));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("a");
    expect(lane("1, 2, 4")).toHaveClass("cp-lane--picked");
    expect(lane("1, 2, 3, 4")).toBeDisabled();
  });

  it("on a right answer, the frog hops the lane lighting each number in turn", async () => {
    allowMotion();
    vi.useFakeTimers();
    const { rerender } = render(stage("pending", vi.fn()));
    fireEvent.click(lane("1, 2, 3, 4"));
    rerender(stage("correct", vi.fn()));
    expect(litCount(lane("1, 2, 3, 4"))).toBe(0);
    act(() => vi.advanceTimersByTime(COUNT_PATH_HOP_MS * 2));
    expect(litCount(lane("1, 2, 3, 4"))).toBe(2);
    act(() => vi.advanceTimersByTime(COUNT_PATH_HOP_MS * 10));
    expect(litCount(lane("1, 2, 3, 4"))).toBe(4);
    expect(lane("1, 2, 3, 4")).toHaveClass("cp-lane--right", "cp-lane--done");
  });

  it("on a skip, the frog stumbles where 3 is missing, a ghost 3 appears, then the right lane lights up", async () => {
    allowMotion();
    vi.useFakeTimers();
    const { rerender, container } = render(stage("pending", vi.fn()));
    fireEvent.click(lane("1, 2, 4"));
    rerender(stage("wrong", vi.fn()));
    act(() => vi.advanceTimersByTime(COUNT_PATH_HOP_MS * 3));
    expect(lane("1, 2, 4")).toHaveClass("cp-lane--stumble");
    expect(lane("1, 2, 4").querySelector(".cp-pad--flaw")).toHaveTextContent("4");
    expect(container.querySelector(".cp-ghost")).toHaveTextContent("3");
    expect(container.querySelector(".cp-splash")).not.toBeNull();
    expect(litCount(lane("1, 2, 3, 4"))).toBe(0);
    act(() => vi.advanceTimersByTime(COUNT_PATH_HOP_MS * 20));
    expect(litCount(lane("1, 2, 3, 4"))).toBe(4);
  });

  it("flags a repeated number on its second pad", async () => {
    const user = userEvent.setup();
    const { rerender } = render(stage("pending", vi.fn()));
    await user.click(lane("1, 2, 2, 3, 4"));
    rerender(stage("wrong", vi.fn()));
    const flaw = lane("1, 2, 2, 3, 4").querySelector(".cp-pad--flaw")!;
    expect(flaw).toHaveClass("cp-pad--repeat");
    expect(Array.from(lane("1, 2, 2, 3, 4").querySelectorAll(".cp-pad")).indexOf(flaw)).toBe(2);
  });

  it("on a timeout, shows the right lane; with reduced motion everything lands in its final state", () => {
    render(stage("wrong", vi.fn()));
    expect(litCount(lane("1, 2, 3, 4"))).toBe(4);
    expect(lane("1, 2, 4")).not.toHaveClass("cp-lane--stumble");
  });

  it("finds the right lane by its counting when no correct answer is passed", () => {
    render(
      <ActivityStage questionId="q2" presentation={presentation} outcome="wrong" onAnswer={vi.fn()}>
        <span />
      </ActivityStage>,
    );
    expect(litCount(lane("1, 2, 3, 4"))).toBe(4);
  });
});

describe("sceneFeedbackHoldMs", () => {
  it("holds count-path feedback long enough for both lanes' hops, and nothing for other scenes", () => {
    expect(sceneFeedbackHoldMs(presentation)).toBeGreaterThan(2 * 5 * COUNT_PATH_HOP_MS);
    expect(sceneFeedbackHoldMs({ scene: { type: "counters" } })).toBe(0);
    expect(sceneFeedbackHoldMs({})).toBe(0);
  });
});
