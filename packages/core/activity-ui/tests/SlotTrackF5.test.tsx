import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { SlotOrderScene as SlotOrderData } from "@learncoreskills/plugin-engine";

import { keyParityGaps } from "@web-i18n/keyParity.js";
import { SceneView } from "../src/SceneView.js";

/** A track 0..4 with gaps at the start (0) and the end (4). */
const track: SlotOrderData = {
  type: "slot-order",
  variant: "track",
  check: "instant",
  skin: "house",
  background: "street",
  slots: [{ id: "s0" }, { id: "s1", fixed: "n1" }, { id: "s2", fixed: "n2" }, { id: "s3", fixed: "n3" }, { id: "s4" }],
  cards: [
    { id: "n0", glyph: "0" },
    { id: "n1", glyph: "1" },
    { id: "n2", glyph: "2" },
    { id: "n3", glyph: "3" },
    { id: "n4", glyph: "4" },
  ],
  solution: ["n0", "n1", "n2", "n3", "n4"],
  layoutSeed: 3,
};

function renderScene(scene = track) {
  const onAnswer = vi.fn();
  const utils = render(<SceneView scene={scene} label="Fill the street" outcome="pending" reducedMotion onAnswer={onAnswer} />);
  const card = (id: string) => utils.container.querySelector<HTMLElement>(`.so-card[data-card-id="${id}"]`)!;
  const slot = (n: number) => screen.getByLabelText(new RegExp(`^Place ${n.toString()}\\b`));
  return { ...utils, onAnswer, card, slot };
}

describe("slot track F5 extensions", () => {
  it("draws the house skin and has no Done button in instant mode", () => {
    const { container } = renderScene();
    expect(container.querySelector(".so-skin-house")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
  });

  it("bounces a wrong card back to the tray with a hint and keeps the slot empty", async () => {
    const user = userEvent.setup();
    const { card, slot, onAnswer, container } = renderScene();
    await user.click(card("n4"));
    await user.click(slot(1));
    expect(slot(1)).toHaveAccessibleName("Place 1, empty");
    expect(card("n4")).toHaveClass("so-card--bounce");
    expect(container.querySelector(".so-flaw")).toHaveTextContent("Not that one here.");
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("fills a gap at 0 and at the end, then submits by itself (tap and keyboard)", async () => {
    const user = userEvent.setup();
    const { card, slot, onAnswer } = renderScene();
    await user.click(card("n0"));
    await user.click(slot(1));
    expect(slot(1)).toHaveAccessibleName("Place 1: 0");
    card("n4").focus();
    await user.keyboard("{Enter}");
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("n0,n1,n2,n3,n4");
  });

  it("uses a custom wrong hint when the data gives one", async () => {
    const user = userEvent.setup();
    const { card, slot, container } = renderScene({ ...track, hints: { wrong: "scene.flaw.order" } });
    await user.click(card("n4"));
    await user.click(slot(1));
    expect(container.querySelector(".so-flaw")?.textContent).toBeTruthy();
  });

  it("has en and fr text for the bounce hint", () => {
    const gaps = keyParityGaps(["scene.slot-order.bounce"]);
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });
});
