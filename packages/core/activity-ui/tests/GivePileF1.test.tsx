import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { BuildSetScene as BuildSetData } from "@learncoreskills/plugin-engine";

import { keyParityGaps } from "@web-i18n/keyParity.js";
import { rowsOf } from "../src/scenes/BuildSetScene.js";
import { SceneView } from "../src/SceneView.js";

const pile = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i.toString()}`, glyph: "🍎", zone: "pile" }));

const give: BuildSetData = {
  type: "build-set",
  variant: "give",
  emoji: "🍎",
  items: pile(8),
  zones: [
    { id: "pile", kind: "pile" },
    { id: "plate", kind: "plate" },
  ],
  target: "5|3",
  showCount: true,
  undo: true,
  rowsOfFive: true,
  layoutSeed: 4,
};

function renderScene(scene: BuildSetData, outcome: "pending" | "correct" = "pending") {
  const onAnswer = vi.fn();
  const utils = render(<SceneView scene={scene} label="Give three" outcome={outcome} reducedMotion onAnswer={onAnswer} />);
  const items = () => Array.from(utils.container.querySelectorAll<HTMLElement>(".bs-item"));
  return { ...utils, onAnswer, items };
}

describe("give-pile F1 extensions", () => {
  it("splits items into rows of five", () => {
    expect(rowsOf([1, 2, 3, 4, 5, 6, 7], true).map((r) => r.length)).toEqual([5, 2]);
    expect(rowsOf([1, 2, 3], false)).toEqual([[1, 2, 3]]);
    const { container } = renderScene(give);
    const rows = container.querySelectorAll(".bs-zone--pile .bs-row");
    expect(Array.from(rows).map((r) => r.children.length)).toEqual([5, 3]);
  });

  it("gives with taps and takes the last move back with Undo (keyboard works too)", async () => {
    const user = userEvent.setup();
    const { items, onAnswer } = renderScene(give);
    const undo = screen.getByRole("button", { name: "Undo" });
    expect(undo).toBeDisabled();
    await user.click(items()[0]!);
    await user.click(items()[0]!);
    expect(container0(".bs-zone--plate .bs-item")).toHaveLength(2);
    expect(screen.getByText("2")).toBeInTheDocument();
    await user.click(undo);
    expect(container0(".bs-zone--plate .bs-item")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("Took the last one back");
    undo.focus();
    await user.keyboard("{Enter}");
    expect(container0(".bs-zone--plate .bs-item")).toHaveLength(0);
    expect(undo).toBeDisabled();
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("covers a pile with a cloth showing only the count, then shows the items after the answer", () => {
    const covered = { ...give, cover: "pile" };
    const { container, rerender } = renderScene(covered);
    expect(container.querySelector(".bs-zone--pile .bs-item")).toBeNull();
    expect(screen.getByRole("img", { name: "8 under the cloth" })).toBeInTheDocument();
    rerender(<SceneView scene={covered} label="Give" outcome="correct" reducedMotion onAnswer={vi.fn()} />);
    expect(container.querySelectorAll(".bs-zone--pile .bs-item")).toHaveLength(8);
  });

  it("has en and fr text for the new controls", () => {
    expect(keyParityGaps(["scene.build-set.undo", "scene.build-set.undone"])).toMatchObject({ en: [], fr: [], identical: [] });
  });
});

function container0(selector: string): Element[] {
  return Array.from(document.querySelectorAll(selector));
}
