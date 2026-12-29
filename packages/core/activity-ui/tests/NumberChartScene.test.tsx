import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { NumberChartScene as NumberChartData } from "@learncoreskills/plugin-engine";

import { keyParityGaps, keysWithPrefix } from "@web-i18n/keyParity.js";
import { isAnsweringScene, isSceneSupported, SceneView } from "../src/SceneView.js";
import type { SceneOutcome } from "../src/sceneTypes.js";

const patch: NumberChartData = {
  type: "number-chart",
  from: 1,
  to: 10,
  columns: 5,
  mode: "patch",
  blanks: [3, 7],
  tiles: [3, 7, 9],
  layoutSeed: 4,
};
const slide: NumberChartData = { type: "number-chart", from: 1, to: 100, mode: "slide", start: 34, layoutSeed: 1 };
const paint: NumberChartData = { type: "number-chart", from: 1, to: 20, mode: "paint", solution: [10, 20], layoutSeed: 1 };

function renderScene(scene: NumberChartData, opts: { outcome?: SceneOutcome; reducedMotion?: boolean } = {}) {
  const onAnswer = vi.fn();
  const utils = render(
    <SceneView scene={scene} label="Number chart" outcome={opts.outcome ?? "pending"} reducedMotion={opts.reducedMotion ?? true} onAnswer={onAnswer} />,
  );
  return { ...utils, onAnswer };
}

const done = () => screen.getByRole("button", { name: "Done" });
const blank = (n: number) => screen.getByRole("button", { name: new RegExp(`^(Empty square, |Square )row ${Math.floor((n - 1) / 5) + 1}, column ${((n - 1) % 5) + 1}`) });
const tile = (n: number) => screen.getByRole("button", { name: `Number ${n.toString()}` });
const cell = (container: HTMLElement, n: number) => container.querySelector<HTMLElement>(`[data-n='${n.toString()}']`)!;

describe("number-chart scene", () => {
  it("is registered and answering in every mode", () => {
    expect(isSceneSupported(patch)).toBe(true);
    for (const s of [patch, slide, paint]) expect(isAnsweringScene(s)).toBe(true);
  });

  describe("patch", () => {
    it("shows every number but the blanks, which are empty drop squares, and offers the tiles", () => {
      const { container } = renderScene(patch);
      expect(screen.getByRole("group", { name: "Number chart" })).toBeInTheDocument();
      expect(cell(container, 1)).toHaveTextContent("1");
      expect(cell(container, 10)).toHaveTextContent("10");
      expect(container.querySelector("[data-n='3']")).toBeNull();
      expect(blank(3)).toHaveAccessibleName("Empty square, row 1, column 3");
      expect(container.querySelectorAll(".nc-tile")).toHaveLength(3);
      expect(container.querySelector<HTMLElement>(".nc-grid")!.style.gridTemplateColumns).toContain("repeat(5,");
      expect(done()).toBeDisabled();
    });

    it("submits the placed numbers in blanks order once every blank is filled", async () => {
      const user = userEvent.setup();
      const { onAnswer } = renderScene(patch);
      await user.click(tile(7));
      expect(tile(7)).toHaveAttribute("aria-pressed", "true");
      await user.click(blank(7));
      expect(blank(7)).toHaveAccessibleName("Square row 2, column 2: 7");
      expect(done()).toBeDisabled();
      await user.click(tile(3)); // one gap left: it goes straight in
      expect(blank(3)).toHaveAccessibleName("Square row 1, column 3: 3");
      await user.click(done());
      expect(onAnswer).toHaveBeenCalledExactlyOnceWith("3,7");
      expect(done()).toBeDisabled();
    });

    it("submits a wrong order as is (not accepted as the blanks order) and lets a filled blank be taken back", async () => {
      const user = userEvent.setup();
      const { onAnswer } = renderScene(patch);
      await user.click(tile(9));
      await user.click(blank(3));
      await user.click(blank(3));
      expect(screen.getAllByRole("button", { name: /^Number/ })).toHaveLength(3);
      await user.click(tile(7));
      await user.click(blank(3));
      await user.click(tile(3));
      await user.click(done());
      expect(onAnswer).toHaveBeenCalledExactlyOnceWith("7,3");
      expect(onAnswer).not.toHaveBeenCalledWith("3,7");
    });

    it("drops a dragged tile on a blank", () => {
      renderScene(patch);
      document.elementFromPoint = vi.fn(() => blank(7));
      fireEvent.pointerDown(tile(7), { clientX: 0, clientY: 0 });
      fireEvent.pointerUp(tile(7), { clientX: 100, clientY: 0 });
      expect(blank(7)).toHaveAccessibleName("Square row 2, column 2: 7");
    });

    it("lays the tiles out the same way every time", () => {
      const first = renderScene(patch);
      const a = Array.from(first.container.querySelectorAll<HTMLElement>(".nc-tile")).map((t) => t.dataset.tile);
      first.unmount();
      const second = renderScene(patch);
      expect(Array.from(second.container.querySelectorAll<HTMLElement>(".nc-tile")).map((t) => t.dataset.tile)).toEqual(a);
    });
  });

  describe("slide", () => {
    it("starts on `start`, highlights the token and the neighbours it can reach", () => {
      const { container } = renderScene(slide);
      expect(cell(container, 34)).toHaveClass("nc-cell--token");
      expect(cell(container, 34)).toHaveAccessibleName("34, the token is here");
      expect(cell(container, 44)).toHaveClass("nc-cell--reach");
      expect(cell(container, 24)).toHaveClass("nc-cell--reach");
      expect(cell(container, 35)).not.toHaveClass("nc-cell--reach");
      expect(done()).toBeDisabled();
    });

    it("offers only +10 / -10 by default and moves the token with them", async () => {
      const user = userEvent.setup();
      const { container, onAnswer } = renderScene(slide);
      expect(screen.queryByRole("button", { name: "Add 1" })).toBeNull();
      await user.click(screen.getByRole("button", { name: "Add 10" }));
      await user.click(screen.getByRole("button", { name: "Add 10" }));
      expect(cell(container, 54)).toHaveClass("nc-cell--token");
      expect(screen.getByRole("status")).toHaveTextContent("Token on 54");
      await user.click(screen.getByRole("button", { name: "Take away 10" }));
      await user.click(done());
      expect(onAnswer).toHaveBeenCalledExactlyOnceWith("44");
    });

    it("offers the +1 / -1 buttons when steps say so, and the token cannot leave the chart", async () => {
      const user = userEvent.setup();
      const { container, onAnswer } = renderScene({ ...slide, start: 99, steps: [1, 10] });
      expect(screen.getByRole("button", { name: "Add 10" })).toBeDisabled();
      await user.click(screen.getByRole("button", { name: "Add 1" }));
      expect(cell(container, 100)).toHaveClass("nc-cell--token");
      expect(screen.getByRole("button", { name: "Add 1" })).toBeDisabled();
      await user.click(screen.getByRole("button", { name: "Take away 10" }));
      await user.click(screen.getByRole("button", { name: "Take away 1" }));
      await user.click(done());
      expect(onAnswer).toHaveBeenCalledExactlyOnceWith("89");
    });

    it("keeps a token at the top edge from jumping off", () => {
      renderScene({ ...slide, start: 5 });
      expect(screen.getByRole("button", { name: "Take away 10" })).toBeDisabled();
    });

    it("moves the token to a tapped cell and submits that number", async () => {
      const user = userEvent.setup();
      const { container, onAnswer } = renderScene(slide);
      await user.click(cell(container, 45));
      expect(cell(container, 45)).toHaveClass("nc-cell--token");
      await user.click(done());
      expect(onAnswer).toHaveBeenCalledExactlyOnceWith("45");
    });
  });

  describe("paint", () => {
    it("paints and unpaints cells and submits the painted numbers sorted", async () => {
      const user = userEvent.setup();
      const { container, onAnswer } = renderScene(paint);
      expect(done()).toBeDisabled();
      await user.click(cell(container, 20));
      await user.click(cell(container, 5));
      expect(cell(container, 5)).toHaveAttribute("aria-pressed", "true");
      await user.click(cell(container, 5));
      expect(cell(container, 5)).toHaveAttribute("aria-pressed", "false");
      await user.click(cell(container, 10));
      await user.click(done());
      expect(onAnswer).toHaveBeenCalledExactlyOnceWith("10,20");
    });

    it("submits a wrong painting as is", async () => {
      const user = userEvent.setup();
      const { container, onAnswer } = renderScene(paint);
      await user.click(cell(container, 10));
      await user.click(done());
      expect(onAnswer).toHaveBeenCalledExactlyOnceWith("10");
      expect(onAnswer).not.toHaveBeenCalledWith("10,20");
    });
  });

  it("is read-only after the outcome is known and names the miss", async () => {
    const user = userEvent.setup();
    const { container } = renderScene(paint, { outcome: "correct" });
    await user.click(cell(container, 10));
    expect(cell(container, 10)).toHaveAttribute("aria-pressed", "false");
    expect(done()).toBeDisabled();
  });

  it("shows the hint after a wrong answer", async () => {
    const user = userEvent.setup();
    const { container, rerender } = renderScene(paint);
    await user.click(cell(container, 10));
    await user.click(done());
    rerender(<SceneView scene={paint} label="x" outcome="wrong" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByText("Not quite. Look at the numbers around it.")).toBeInTheDocument();
  });

  it("keeps cells and tiles at 44px and only pops tiles when motion is allowed", () => {
    const reduced = renderScene(patch, { reducedMotion: true });
    expect(reduced.container.querySelector(".nc-tile--pop")).toBeNull();
    reduced.unmount();
    const moving = renderScene(patch, { reducedMotion: false });
    expect(moving.container.querySelectorAll(".nc-tile--pop")).toHaveLength(3);
    moving.unmount();
    const { container } = renderScene(paint);
    for (const c of container.querySelectorAll(".nc-cell")) expect(c).toHaveClass("sk-target");
  });

  it("has en and fr strings for every number-chart key", () => {
    const keys = keysWithPrefix("scene.number-chart.");
    expect(keys).toContain("scene.number-chart.label");
    const gaps = keyParityGaps(keys);
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });
});
