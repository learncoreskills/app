import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { CountersScene as CountersData } from "@learncoreskills/plugin-engine";

import { keyParityGaps, keysWithPrefix } from "@web-i18n/keyParity.js";
import { isTapGated, SceneView } from "../src/SceneView.js";

const counters = (count: number, step?: "plus" | "minus"): CountersData => ({
  type: "counters",
  groups: [{ emoji: "🍎", count }],
  ...(step !== undefined && { step }),
});

function renderScene(scene: CountersData, outcome: "pending" | "correct" = "pending") {
  const onReady = vi.fn();
  const utils = render(<SceneView scene={scene} label="One more" outcome={outcome} reducedMotion onReady={onReady} />);
  return { ...utils, onReady };
}

describe("empty container (F8)", () => {
  it("draws zero as an empty container, visual only (no baked text)", () => {
    const { container } = renderScene(counters(0));
    const tray = container.querySelector(".scene-tray")!;
    expect(tray).toHaveClass("scene-tray--empty");
    expect(tray.querySelector(".scene-item")).toBeNull();
    expect(container.querySelector(".scene-empty")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".scene-empty")!.textContent).toBe("🧺");
  });

  it("does not draw the empty container for a non-empty group", () => {
    const { container } = renderScene(counters(2));
    expect(container.querySelector(".scene-empty")).toBeNull();
  });
});

describe("+1 / -1 step mode (F8)", () => {
  it("is tap-gated so the answer waits for the step", () => {
    expect(isTapGated(counters(3, "plus"))).toBe(true);
    expect(isTapGated(counters(3))).toBe(false);
  });

  it("adds one object, outlines it, and reports ready once", async () => {
    const user = userEvent.setup();
    const { container, onReady } = renderScene(counters(3, "plus"));
    expect(container.querySelectorAll(".scene-item")).toHaveLength(3);
    const button = screen.getByRole("button", { name: "Add one" });
    expect(button).toHaveClass("sk-target");
    await user.click(button);
    expect(container.querySelectorAll(".scene-item")).toHaveLength(4);
    expect(container.querySelectorAll(".scene-item--added")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("One added");
    expect(button).toBeDisabled();
    expect(onReady).toHaveBeenCalledExactlyOnceWith();
  });

  it("takes one away and leaves a faded ghost; keyboard works", async () => {
    const user = userEvent.setup();
    const { container, onReady } = renderScene(counters(3, "minus"));
    screen.getByRole("button", { name: "Take one away" }).focus();
    await user.keyboard("{Enter}");
    expect(container.querySelectorAll(".scene-item:not(.scene-item--gone)")).toHaveLength(2);
    expect(container.querySelectorAll(".scene-item--gone")).toHaveLength(1);
    expect(onReady).toHaveBeenCalledOnce();
  });

  it("cannot take one from an empty container", () => {
    renderScene(counters(0, "minus"));
    expect(screen.getByRole("button", { name: "Take one away" })).toBeDisabled();
  });

  it("has en and fr text", () => {
    for (const prefix of ["scene.counters."]) {
      const gaps = keyParityGaps(keysWithPrefix(prefix));
      expect(gaps.en).toEqual([]);
      expect(gaps.fr).toEqual([]);
    }
  });
});
