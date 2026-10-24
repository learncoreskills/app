import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { CountersScene as CountersData } from "@learncoreskills/plugin-engine";

import { keyParityGaps, keysWithPrefix } from "@web-i18n/keyParity.js";
import { SceneView } from "../src/SceneView.js";
import type { SceneOutcome } from "../src/sceneTypes.js";

const two = (a: number, b: number, extra: Partial<CountersData> = {}): CountersData => ({
  type: "counters",
  groups: [
    { emoji: "🍎", count: a },
    { emoji: "🍎", count: b },
  ],
  operator: "vs",
  ...extra,
});

function renderScene(scene: CountersData, outcome: SceneOutcome = "pending", reducedMotion = true) {
  return render(<SceneView scene={scene} label="Compare" outcome={outcome} reducedMotion={reducedMotion} />);
}

afterEach(() => vi.useRealTimers());

describe("counters F4 extensions", () => {
  it("flashes, hides, and lets the child see it again for free", async () => {
    vi.useFakeTimers();
    const { container } = renderScene({ type: "counters", groups: [{ emoji: "🍎", count: 3 }], flashMs: 500, replay: true }, "pending", false);
    const tray = () => container.querySelector(".scene-tray")!;
    expect(screen.queryByRole("button", { name: "Show again" })).toBeNull();
    act(() => void vi.advanceTimersByTime(600));
    expect(tray()).toHaveClass("scene-tray--hidden");
    const again = screen.getByRole("button", { name: "Show again" });
    expect(again.className).toContain("sk-target");
    await act(async () => again.click());
    expect(tray()).not.toHaveClass("scene-tray--hidden");
    act(() => void vi.advanceTimersByTime(600));
    expect(tray()).toHaveClass("scene-tray--hidden");
  });

  it("never hides under reduced motion, so there is no replay to ask for", () => {
    renderScene({ type: "counters", groups: [{ emoji: "🍎", count: 3 }], flashMs: 500, replay: true });
    expect(screen.queryByRole("button", { name: "Show again" })).toBeNull();
  });

  it("shows spread, squeeze, add, remove and a cover as classes the child can watch", () => {
    const { container, rerender } = renderScene(two(4, 4, { transform: "spread" }));
    expect(container.querySelectorAll(".scene-tray")[1]).toHaveClass("scene-tray--spread");
    rerender(<SceneView scene={two(4, 4, { transform: "squeeze" })} label="c" outcome="pending" reducedMotion />);
    expect(container.querySelectorAll(".scene-tray")[1]).toHaveClass("scene-tray--squeeze");
    rerender(<SceneView scene={two(4, 5, { transform: "add" })} label="c" outcome="pending" reducedMotion />);
    expect(container.querySelectorAll(".scene-item--added")).toHaveLength(1);
    rerender(<SceneView scene={two(4, 3, { transform: "remove" })} label="c" outcome="pending" reducedMotion />);
    expect(container.querySelectorAll(".scene-item--gone")).toHaveLength(1);
    rerender(<SceneView scene={two(4, 4, { transform: "spread", covered: true })} label="c" outcome="pending" reducedMotion />);
    expect(container.querySelector(".counters-cloth")).not.toBeNull();
    rerender(<SceneView scene={two(4, 4, { transform: "spread", covered: true })} label="c" outcome="correct" reducedMotion />);
    expect(container.querySelector(".counters-cloth")).toBeNull();
  });

  it("pairs one to one after the answer and makes the leftovers glow", () => {
    const scene = two(5, 3, { pairing: true });
    const { container, rerender } = renderScene(scene);
    expect(container.querySelector(".scene-counters--paired")).toBeNull();
    rerender(<SceneView scene={scene} label="Compare" outcome="wrong" reducedMotion />);
    expect(container.querySelectorAll(".pair-line--on")).toHaveLength(3);
    expect(container.querySelectorAll(".scene-item--leftover")).toHaveLength(2);
    expect(screen.getByRole("group", { name: "3 pairs, 2 left over" })).toBeInTheDocument();
  });

  it("an equal pair has no leftovers", () => {
    const { container } = renderScene(two(4, 4, { pairing: true }), "correct");
    expect(container.querySelectorAll(".scene-item--leftover")).toHaveLength(0);
    expect(container.querySelectorAll(".pair-line--on")).toHaveLength(4);
  });

  it("keeps the replay button keyboard-operable", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderScene({ type: "counters", groups: [{ emoji: "🍎", count: 2 }], flashMs: 100, replay: true }, "pending", false);
    await act(async () => void vi.advanceTimersByTime(200));
    screen.getByRole("button", { name: "Show again" }).focus();
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("button", { name: "Show again" })).toBeNull();
  });

  it("has en and fr text for the new strings", () => {
    const gaps = keyParityGaps(keysWithPrefix("scene.counters."));
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });
});
