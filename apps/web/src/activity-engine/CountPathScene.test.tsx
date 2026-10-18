import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { QuestionPresentation } from "../domain/session/exerciseRegistry.js";
import { ActivityStage } from "./ActivityStage.js";
import { COUNT_PATH_HOP_MS, sceneFeedbackHoldMs } from "@learncoreskills/activity-ui";
import type { SceneOutcome } from "@learncoreskills/activity-ui";
import { findFlaw } from "@learncoreskills/activity-ui";
import { strings } from "../i18n/strings.js";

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

  it("flags an untouched object (null) and a number said with no object", () => {
    expect(findFlaw([1, null, 3])).toEqual({ index: 1, kind: "missed" });
    expect(findFlaw([1, 2, 3], [2])).toEqual({ index: 2, kind: "air" });
    expect(findFlaw([1, 2, 3], [])).toBeNull();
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

describe("count-path scene, touch once pads", () => {
  const touchOnce: QuestionPresentation = {
    kind: "choice",
    prompt: "Touch each once.",
    options: [
      { id: "a", label: "missed one" },
      { id: "b", label: "right" },
      { id: "c", label: "air" },
    ],
    scene: {
      type: "count-path",
      emoji: "🍎",
      paths: [
        { optionId: "a", numbers: [1, null, 3] },
        { optionId: "b", numbers: [1, 2, 3] },
        { optionId: "c", numbers: [1, 2, 3], noObject: [2] },
      ],
    },
  };

  function renderTouch(outcome: SceneOutcome) {
    return render(
      <ActivityStage
        questionId="t1"
        presentation={touchOnce}
        outcome={outcome}
        correctAnswer="b"
        onAnswer={vi.fn()}
      >
        <span />
      </ActivityStage>,
    );
  }

  it("draws an object per pad; an untouched pad is unlit with no number; a no-object pad has a number only", () => {
    const { container } = renderTouch("pending");
    const missed = container.querySelectorAll("button")[0]!;
    const pads = missed.querySelectorAll(".cp-pad");
    expect(pads).toHaveLength(3);
    expect(pads[1]).toHaveClass("cp-pad--unlit");
    expect(pads[1]!.querySelector(".cp-num")).toBeNull();
    expect(pads[1]!.querySelector(".cp-obj")).not.toBeNull();
    expect(missed).toHaveAccessibleName("1, skipped object, 3");
    const air = container.querySelectorAll("button")[2]!;
    const airPads = air.querySelectorAll(".cp-pad");
    expect(airPads[2]).toHaveClass("cp-pad--empty");
    expect(airPads[2]!.querySelector(".cp-obj")).toBeNull();
    expect(airPads[2]!.querySelector(".cp-num")).toHaveTextContent("3");
    expect(air.querySelectorAll(".cp-dot")).toHaveLength(0);
  });

  it("only lights pads that have a number, and picks the lane with no flaw as right", () => {
    const { container } = renderTouch("wrong");
    const lanes = container.querySelectorAll("button");
    expect(lanes[1]!.querySelectorAll(".cp-pad--lit")).toHaveLength(3);
    expect(lanes[0]!.querySelectorAll(".cp-pad--lit")).toHaveLength(0);
  });
});

describe("count-path scene, mistake captions (050)", () => {
  const kinds: [string, (number | null)[], number[] | undefined, string][] = [
    ["skip", [1, 2, 4], undefined, "countPath.flaw.skip"],
    ["repeat", [1, 2, 2], undefined, "countPath.flaw.repeat"],
    ["swap", [1, 3, 2], undefined, "countPath.flaw.swap"],
    ["untouched", [1, null, 3], undefined, "countPath.flaw.untouched"],
    ["extra", [1, 2, 3], [2], "countPath.flaw.extra"],
  ];

  function renderCaption(
    lang: "en" | "fr",
    numbers: (number | null)[],
    noObject: number[] | undefined,
    pick: boolean,
  ) {
    const p: QuestionPresentation = {
      kind: "choice",
      prompt: "Touch each once.",
      options: [
        { id: "a", label: "wrong" },
        { id: "b", label: "right" },
      ],
      scene: {
        type: "count-path",
        emoji: "🍎",
        paths: [
          { optionId: "a", numbers, ...(noObject && { noObject }) },
          { optionId: "b", numbers: [1, 2, 3] },
        ],
      },
    };
    const ui = (outcome: SceneOutcome) => (
      <MemoryRouter initialEntries={[`/${lang}/x`]}>
        <ActivityStage
          questionId="c1"
          presentation={p}
          outcome={outcome}
          correctAnswer="b"
          onAnswer={vi.fn()}
        >
          <span />
        </ActivityStage>
      </MemoryRouter>
    );
    const view = render(ui("pending"));
    if (pick) {
      fireEvent.click(view.container.querySelectorAll("button")[0]!);
      view.rerender(ui("wrong"));
    } else {
      fireEvent.click(view.container.querySelectorAll("button")[1]!);
      view.rerender(ui("correct"));
    }
    return view;
  }

  it.each(kinds)(
    "shows the %s caption in English and French after a wrong pick",
    (_k, numbers, noObject, key) => {
      for (const lang of ["en", "fr"] as const) {
        const { unmount } = renderCaption(lang, numbers, noObject, true);
        expect(document.querySelector(".cp-caption")).toHaveTextContent(
          (strings[lang] as Record<string, string>)[key]!,
        );
        unmount();
      }
      expect((strings.fr as Record<string, string>)[key]).not.toBe(
        (strings.en as Record<string, string>)[key],
      );
    },
  );

  it("shows no caption on a correct answer", () => {
    renderCaption("en", [1, 2, 4], undefined, false);
    expect(document.querySelector(".cp-caption")).toBeNull();
  });
});
