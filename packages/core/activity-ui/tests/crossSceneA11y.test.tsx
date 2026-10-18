import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ALL_SCENES, type SceneFixture } from "./sceneFixtures.js";
import { SceneView } from "../src/SceneView.js";
import type { SceneOutcome } from "../src/sceneTypes.js";

// 051 T112: every new / extended scene is operable by everyone: named controls, 44px targets, one
// primary action, a text label for the whole scene, and no timers under reduced motion.

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/activityEngine.css"), "utf8");
const REM = 16;

/** Smallest min-width / min-height (px) any rule for this class gives, or 0 when none does. */
function minSizePx(cls: string): number {
  let best = 0;
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = m[1]!.split(",").map((s) => s.trim());
    if (!selectors.some((s) => s.split(/\s+/).pop()!.replace(/:[\w-]+(\([^)]*\))?/g, "").includes(`.${cls}`))) continue;
    for (const d of m[2]!.matchAll(/min-(?:width|height)\s*:\s*([\d.]+)(px|rem)/g)) {
      const px = Number(d[1]) * (d[2] === "rem" ? REM : 1);
      best = Math.max(best, px);
    }
  }
  return best;
}

/** Wide enough: the sk-target / sk-done classes (>= 44px) or a class of its own with a >= 44px min size. */
function hasTargetSize(el: HTMLElement): boolean {
  return Array.from(el.classList).some((c) => c === "sk-target" || c === "sk-done" || minSizePx(c) >= 44);
}

function renderScene(f: SceneFixture, outcome: SceneOutcome = "pending") {
  return render(
    <SceneView scene={f.scene} label={f.label} outcome={outcome} reducedMotion onAnswer={vi.fn()} onReady={vi.fn()} />,
  );
}

const controls = (c: HTMLElement) => Array.from(c.querySelectorAll<HTMLElement>("button, [role='button'], [tabindex]"));

afterEach(() => vi.useRealTimers());

describe("cross-scene accessibility (5 new + 3 extended scenes)", () => {
  it("covers every new and extended scene", () => {
    const names = ALL_SCENES.map((f) => f.scene.type);
    for (const type of ["build-set", "slot-order", "shape-board", "grid-moves", "measure-compare", "counters", "ten-frame", "count-path", "clock-face", "number-chart"]) {
      expect(names).toContain(type);
    }
  });

  for (const f of ALL_SCENES) {
    describe(f.name, () => {
      it("is one group (or image) labelled with the text form of the question", () => {
        const { container } = renderScene(f);
        const root = container.querySelector<HTMLElement>("[data-scene-type]")!;
        expect(root).toHaveAttribute("aria-label", f.label);
        expect(["group", "img"]).toContain(root.getAttribute("role"));
        if (f.answering) expect(root).toHaveAttribute("role", "group");
        expect(f.label).toMatch(/[A-Za-z]/);
      });

      it("gives every interactive node an accessible name", () => {
        const { container } = renderScene(f);
        const nodes = controls(container);
        if (!f.answering && nodes.length === 0) return;
        for (const node of nodes) expect(node, node.outerHTML.slice(0, 80)).toHaveAccessibleName();
      });

      it("makes every enabled button at least 44px (target class or sized rule)", () => {
        const { container } = renderScene(f);
        const buttons = Array.from(container.querySelectorAll<HTMLElement>("button, [role='button']"));
        for (const b of buttons) expect(hasTargetSize(b), `${b.className || b.tagName} is under 44px`).toBe(true);
      });

      it("has at most one primary action", () => {
        const { container } = renderScene(f);
        const primary = container.querySelectorAll(".sk-done");
        expect(primary.length).toBe(f.answering && f.scene.type !== "ten-frame" ? 1 : primary.length);
        expect(primary.length).toBeLessThanOrEqual(1);
      });

      it("reaches its end state under reduced motion without any timer", () => {
        vi.useFakeTimers();
        const pending = renderScene(f);
        expect(vi.getTimerCount()).toBe(0);
        pending.unmount();
        const finished = renderScene(f, "correct");
        expect(vi.getTimerCount()).toBe(0);
        expect(finished.container.querySelector("[data-scene-type]")).not.toBeNull();
      });
    });
  }

  it("flash-dots keeps the dots on screen under reduced motion instead of hiding them after flashMs", () => {
    vi.useFakeTimers();
    const f = ALL_SCENES.find((x) => x.name.startsWith("counters flash"))!;
    const { container } = renderScene(f);
    const before = container.querySelectorAll(".scene-counters-item, .counter, .scene-counters-cluster *").length;
    vi.advanceTimersByTime(5000);
    expect(container.querySelectorAll(".scene-counters-item, .counter, .scene-counters-cluster *").length).toBe(before);
    expect(container.querySelector(".scene-counters--hidden, .scene-counters-cloth, [data-hidden='true']")).toBeNull();
  });

  it("holds-more shows the finished pour at once under reduced motion", () => {
    const f = ALL_SCENES.find((x) => x.name.includes("holds-more"))!;
    const { container } = renderScene(f, "correct");
    const reveal = container.querySelector(".mc-reveal");
    expect(reveal).not.toBeNull();
    expect(reveal).toHaveAttribute("data-step");
  });

  it("an answering scene stays operable by keyboard: Done is a real button that starts disabled", async () => {
    const user = userEvent.setup();
    for (const f of ALL_SCENES.filter((x) => x.answerWrong)) {
      const { container, unmount } = renderScene(f);
      expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
      await f.answerWrong!(user, container);
      unmount();
    }
  });
});

describe("scene-kit target tokens", () => {
  it("defines the shared 44px target and the Done size in activityEngine.css", () => {
    expect(css).toMatch(/--sk-target:\s*44px/);
    expect(minSizePx("sk-done")).toBeGreaterThanOrEqual(44);
  });
});
