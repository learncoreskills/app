import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { QuestionPresentation } from "../domain/session/exerciseRegistry.js";
import { ActivityStage } from "./ActivityStage.js";
import { isAnsweringScene, isSceneSupported } from "@learncoreskills/activity-ui";
import type { SceneOutcome } from "@learncoreskills/activity-ui";

function renderStage(
  presentation: QuestionPresentation,
  outcome: SceneOutcome = "pending",
  questionId = "q1",
) {
  return render(
    <ActivityStage questionId={questionId} presentation={presentation} outcome={outcome}>
      <button type="button">answer</button>
    </ActivityStage>,
  );
}

/** Makes the environment report "motion is fine", so decorative animation/confetti turn on. */
function allowMotion() {
  const listeners = new Set<() => void>();
  const mql = {
    matches: false,
    addEventListener: (_: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
  };
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => mql),
  );
  return {
    setReduced(reduced: boolean) {
      mql.matches = reduced;
      listeners.forEach((cb) => cb());
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("isSceneSupported", () => {
  it("knows the v1 scene types and rejects anything else", () => {
    expect(isSceneSupported({ type: "counters" })).toBe(true);
    expect(isSceneSupported({ type: "ten-frame" })).toBe(true);
    expect(isSceneSupported({ type: "number-line" })).toBe(true);
    expect(isSceneSupported({ type: "clock" })).toBe(false);
    expect(isSceneSupported({ type: "toString" })).toBe(false);
    expect(isSceneSupported(undefined)).toBe(false);
  });

  it("treats every declared 051 scene type as supported and the answering ones as answering", () => {
    expect(isSceneSupported({ type: "measure-compare" })).toBe(true);
    expect(isAnsweringScene({ type: "measure-compare" } as never)).toBe(true);
  });
});

describe("ActivityStage — text fallback", () => {
  it("renders an equation without a scene as text with '= ?', plus the answer controls", () => {
    renderStage({ kind: "equation", equation: "3 + 4" });
    expect(screen.getByText("3 + 4 = ?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "answer" })).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("renders a choice prompt without a scene as text", () => {
    renderStage({ kind: "choice", prompt: "Which is bigger?", options: [] });
    expect(screen.getByText("Which is bigger?")).toBeInTheDocument();
  });

  it("falls back to the text form for a scene type this app doesn't know", () => {
    const presentation = {
      kind: "equation",
      equation: "🕒",
      scene: { type: "clock", hour: 3 },
    } as unknown as QuestionPresentation;
    renderStage(presentation);
    expect(screen.getByText("🕒 = ?")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("falls back to the text form for a scene type this build does not know", () => {
    const presentation = {
      kind: "choice",
      prompt: "Put them in order",
      options: [],
      scene: { type: "clock", layoutSeed: 1 },
    } as unknown as QuestionPresentation;
    renderStage(presentation);
    expect(screen.getByText("Put them in order")).toBeInTheDocument();
    expect(document.querySelector("[data-scene-type]")).toBeNull();
  });
});

describe("ActivityStage — counters scene", () => {
  it("draws one element per object, labelled with the text form, and hides the raw emoji string", () => {
    renderStage({
      kind: "equation",
      equation: "🍎🍎🍎",
      scene: { type: "counters", groups: [{ emoji: "🍎", count: 3 }] },
    });
    const scene = screen.getByRole("img", { name: "🍎🍎🍎" });
    expect(scene.querySelectorAll(".scene-item")).toHaveLength(3);
    expect(screen.queryByText("🍎🍎🍎 = ?")).not.toBeInTheDocument();
    expect(screen.queryByText("= ?")).not.toBeInTheDocument();
  });

  it("shows the operator (minus as a real minus sign) and a trailing '= ?' for arithmetic", () => {
    renderStage({
      kind: "equation",
      equation: "🍎🍎 - 🍎",
      scene: {
        type: "counters",
        groups: [
          { emoji: "🍎", count: 2 },
          { emoji: "🍎", count: 1 },
        ],
        operator: "-",
      },
    });
    expect(screen.getByText("−")).toBeInTheDocument();
    expect(screen.getByText("= ?")).toBeInTheDocument();
  });

  it("shows a 'vs' chip and the caption for a comparison, without the long prompt", () => {
    renderStage({
      kind: "choice",
      prompt: "🐶🐶 vs 🐱 — which side has more?",
      options: [],
      scene: {
        type: "counters",
        groups: [
          { emoji: "🐶", count: 2 },
          { emoji: "🐱", count: 1 },
        ],
        operator: "vs",
        caption: "Which side has more?",
      },
    });
    expect(screen.getByText("vs")).toBeInTheDocument();
    expect(screen.getByText("Which side has more?")).toBeInTheDocument();
    expect(screen.queryByText(/— which side has more\?/)).not.toBeInTheDocument();
    expect(screen.queryByText("= ?")).not.toBeInTheDocument();
  });

  it("renders an empty tray for a zero count", () => {
    renderStage({
      kind: "choice",
      prompt: "which number?",
      options: [],
      scene: { type: "counters", groups: [{ emoji: "⭐", count: 0 }] },
    });
    expect(screen.getByRole("img").querySelectorAll(".scene-item")).toHaveLength(0);
  });

  it("keeps flashed counters on screen, with no timer, under reduced motion", () => {
    vi.useFakeTimers();
    renderStage({
      kind: "equation",
      equation: "⭐⭐",
      scene: { type: "counters", groups: [{ emoji: "⭐", count: 2 }], flashMs: 500 },
    });
    expect(vi.getTimerCount()).toBe(0);
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole("img").querySelector(".scene-tray")).not.toHaveClass("scene-tray--hidden");
  });

  it("hides flashed counters after flashMs", () => {
    allowMotion();
    vi.useFakeTimers();
    renderStage({
      kind: "equation",
      equation: "⭐⭐",
      scene: { type: "counters", groups: [{ emoji: "⭐", count: 2 }], flashMs: 500 },
    });
    const tray = screen.getByRole("img").querySelector(".scene-tray")!;
    expect(tray).not.toHaveClass("scene-tray--hidden");
    act(() => vi.advanceTimersByTime(500));
    expect(tray).toHaveClass("scene-tray--hidden");
  });
});

describe("ActivityStage — ten-frame scene", () => {
  const presentation: QuestionPresentation = {
    kind: "equation",
    equation: "🔵🔵🔵",
    scene: { type: "ten-frame", filled: 3, emoji: "🔵", flashMs: 1000 },
  };

  it("draws a 10-cell frame with `filled` counters", () => {
    renderStage(presentation);
    const scene = screen.getByRole("img");
    expect(scene.querySelectorAll(".scene-cell")).toHaveLength(10);
    expect(scene.querySelectorAll(".scene-cell--filled")).toHaveLength(3);
  });

  it("uses two frames above ten, caps at twenty, and defaults to a dot", () => {
    renderStage({ kind: "equation", equation: "x", scene: { type: "ten-frame", filled: 25 } });
    const scene = screen.getByRole("img");
    expect(scene.querySelectorAll(".scene-ten-frame")).toHaveLength(2);
    expect(scene.querySelectorAll(".scene-cell--filled")).toHaveLength(20);
    expect(scene.querySelector(".scene-item")).toHaveTextContent("●");
  });

  it("hides the counters after the flash, then reveals them once feedback shows", () => {
    allowMotion();
    vi.useFakeTimers();
    const { rerender } = renderStage(presentation);
    const frame = () => screen.getByRole("img").querySelector(".scene-ten-frame")!;
    expect(frame()).not.toHaveClass("scene-ten-frame--hidden");
    act(() => vi.advanceTimersByTime(1000));
    expect(frame()).toHaveClass("scene-ten-frame--hidden");

    rerender(
      <ActivityStage questionId="q1" presentation={presentation} outcome="wrong">
        <span />
      </ActivityStage>,
    );
    expect(frame()).not.toHaveClass("scene-ten-frame--hidden");
  });
});

describe("ActivityStage — number-line scene", () => {
  const presentation: QuestionPresentation = {
    kind: "equation",
    equation: "2, 4, 6",
    scene: { type: "number-line", min: 0, max: 10, step: 2, marked: [2, 4, 6], unknown: 8 },
  };

  it("labels every tick, draws a hop between consecutive known values and a '?' on the unknown", () => {
    renderStage(presentation);
    const scene = screen.getByRole("img", { name: "2, 4, 6" });
    expect(scene.querySelectorAll(".nl-tick")).toHaveLength(6);
    expect(scene.querySelectorAll(".nl-hop:not(.nl-hop--next)")).toHaveLength(2);
    expect(scene.querySelector(".nl-unknown")).toHaveTextContent("?");
    expect(scene.querySelector(".nl-frog")).not.toHaveClass("nl-frog--hop");
  });

  it("reveals the value and makes the frog hop onto it on a correct answer", () => {
    renderStage(presentation, "correct");
    const scene = screen.getByRole("img");
    expect(scene.querySelector(".nl-unknown")).toHaveTextContent("8");
    expect(scene.querySelector(".nl-unknown")).toHaveClass("nl-unknown--correct");
    expect(scene.querySelector(".nl-frog")).toHaveClass("nl-frog--hop");
  });

  it("reveals the value without a hop on a wrong answer", () => {
    renderStage(presentation, "wrong");
    const scene = screen.getByRole("img");
    expect(scene.querySelector(".nl-unknown")).toHaveClass("nl-unknown--wrong");
    expect(scene.querySelector(".nl-frog")).not.toHaveClass("nl-frog--hop");
  });

  it("survives a degenerate scene (zero step, no marks)", () => {
    renderStage({
      kind: "equation",
      equation: "?",
      scene: { type: "number-line", min: 5, max: 5, step: 0, marked: [] },
    });
    const scene = screen.getByRole("img");
    expect(scene.querySelectorAll(".nl-tick")).toHaveLength(0);
    expect(scene.querySelector(".nl-frog")).toBeNull();
  });
});

describe("ActivityStage — feedback motion", () => {
  it("marks the outcome on the stage", () => {
    const { container } = renderStage({ kind: "equation", equation: "1 + 1" }, "wrong");
    expect(container.querySelector(".activity-stage")).toHaveClass("activity-stage--wrong");
  });

  it("is motionless (no animation class, no confetti canvas) when motion can't be confirmed", () => {
    const { container } = renderStage({ kind: "equation", equation: "1 + 1" }, "correct");
    const stage = container.querySelector(".activity-stage")!;
    expect(stage).toHaveClass("activity-stage--correct");
    expect(stage).not.toHaveClass("activity-stage--animated");
    expect(container.querySelector("canvas")).toBeNull();
  });

  it("animates and fires a canvas confetti burst on a correct answer when motion is allowed", () => {
    allowMotion();
    const ctx = {
      scale: vi.fn(),
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      fillRect: vi.fn(),
      globalAlpha: 1,
      fillStyle: "",
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      ctx as unknown as CanvasRenderingContext2D,
    );
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    const presentation: QuestionPresentation = { kind: "equation", equation: "1 + 1" };
    const { container, rerender } = renderStage(presentation, "pending");
    expect(container.querySelector(".activity-stage")).toHaveClass("activity-stage--animated");
    expect(container.querySelector("canvas")).not.toBeNull();
    expect(frames).toHaveLength(0);

    rerender(
      <ActivityStage questionId="q1" presentation={presentation} outcome="correct">
        <span />
      </ActivityStage>,
    );
    expect(frames).toHaveLength(1);
    const start = performance.now();
    frames[0]!(start + 16);
    expect(ctx.fillRect).toHaveBeenCalled();
    expect(frames).toHaveLength(2);
    frames[1]!(start + 5000); // past the burst's duration: clears and stops requesting frames
    expect(frames).toHaveLength(2);
  });

  it("skips confetti when the canvas has no 2d context", () => {
    allowMotion();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const raf = vi.fn();
    vi.stubGlobal("requestAnimationFrame", raf);
    renderStage({ kind: "equation", equation: "1 + 1" }, "correct");
    expect(raf).not.toHaveBeenCalled();
  });

  it("drops motion live when the device switches to reduced motion", () => {
    const media = allowMotion();
    const { container } = renderStage({ kind: "equation", equation: "1 + 1" });
    expect(container.querySelector(".activity-stage")).toHaveClass("activity-stage--animated");
    act(() => media.setReduced(true));
    expect(container.querySelector(".activity-stage")).not.toHaveClass("activity-stage--animated");
  });
});

describe("ActivityStage — replay and sticker reward (070 FR-7)", () => {
  const choice: QuestionPresentation = {
    kind: "choice",
    prompt: "How many apples?",
    options: [],
    scene: { type: "counters", groups: [{ emoji: "🍎", count: 3 }] },
  } as unknown as QuestionPresentation;

  it("offers a named replay button that reads the question aloud when speech is available", async () => {
    const speak = vi.fn();
    const cancel = vi.fn();
    vi.stubGlobal("speechSynthesis", { speak, cancel });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        constructor(public text: string) {}
      },
    );
    renderStage(choice);
    const button = screen.getByRole("button", { name: "Hear it again" });
    expect(button.classList.contains("sk-target")).toBe(true);
    button.click();
    expect(speak).toHaveBeenCalledTimes(1);
    expect((speak.mock.calls[0]![0] as { text: string; lang: string }).text).toBe("How many apples?");
    expect((speak.mock.calls[0]![0] as { lang: string }).lang).toBe("en-US");
  });

  it("hides the replay button when the browser cannot speak", () => {
    renderStage(choice);
    expect(screen.queryByRole("button", { name: "Hear it again" })).not.toBeInTheDocument();
  });

  it("shows a static sticker row on a correct answer, with or without motion, and not otherwise", () => {
    const { unmount } = renderStage(choice, "correct");
    expect(screen.getByRole("status")).toHaveTextContent("Sticker earned!");
    unmount();
    renderStage(choice, "wrong");
    expect(screen.queryByText("Sticker earned!")).not.toBeInTheDocument();
  });
});
