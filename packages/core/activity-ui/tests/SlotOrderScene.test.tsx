import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { SlotOrderScene as SlotOrderData } from "@learncoreskills/plugin-engine";

import { keyParityGaps, keysWithPrefix } from "@web-i18n/keyParity.js";
import { slotOrderFlaw } from "../src/scenes/SlotOrderScene.js";
import { SceneView } from "../src/SceneView.js";
import type { SceneOutcome } from "../src/sceneTypes.js";

const week: SlotOrderData = {
  type: "slot-order",
  variant: "strip",
  background: "week",
  slots: [{ id: "s0" }, { id: "s1" }, { id: "s2" }],
  cards: [
    { id: "d0", glyph: "🏫", label: "slotOrder.day.mon" },
    { id: "d1", glyph: "🏫", label: "slotOrder.day.tue" },
    { id: "d2", glyph: "🏫", label: "slotOrder.day.wed" },
  ],
  solution: ["d0", "d1", "d2"],
  layoutSeed: 5,
};

/** Monday is given; the child fills the last two. */
const gap: SlotOrderData = {
  ...week,
  slots: [{ id: "s0", fixed: "d0" }, { id: "s1" }, { id: "s2" }],
};

/** A pattern whose tokens can be used again. */
const pattern: SlotOrderData = {
  type: "slot-order",
  variant: "pattern",
  slots: [
    { id: "s0", glyph: "🔴" },
    { id: "s1", glyph: "🔵" },
    { id: "s2", glyph: "🔴" },
    { id: "s3", glyph: "🔵" },
  ],
  cards: [
    { id: "k0", glyph: "🐱", copies: 3 },
    { id: "k1", glyph: "🐶", copies: 3 },
  ],
  solution: ["k0", "k1", "k0", "k1"],
  layoutSeed: 2,
};

/** One picture, two parts of the sky; either could be right. */
const sky: SlotOrderData = {
  type: "slot-order",
  variant: "sky",
  slots: [
    { id: "morning", glyph: "🌅", label: "slotOrder.zone.morning" },
    { id: "evening", glyph: "🌆", label: "slotOrder.zone.evening" },
  ],
  cards: [{ id: "brush", glyph: "🪥", label: "slotOrder.act.brush" }],
  solution: [
    ["brush", "_"],
    ["_", "brush"],
  ],
  layoutSeed: 1,
};

function renderScene(
  scene: SlotOrderData,
  opts: { outcome?: SceneOutcome; reducedMotion?: boolean; answer?: boolean } = {},
) {
  const onAnswer = opts.answer === false ? undefined : vi.fn();
  const utils = render(
    <SceneView
      scene={scene}
      label="Put the days in order"
      outcome={opts.outcome ?? "pending"}
      reducedMotion={opts.reducedMotion ?? true}
      {...(onAnswer && { onAnswer })}
    />,
  );
  const slot = (n: number) => screen.getByLabelText(new RegExp(`^Place ${n.toString()}\\b`));
  const card = (name: string) => screen.getByRole("button", { name: `${name}, choice` });
  const trayCards = () => Array.from(utils.container.querySelectorAll<HTMLElement>(".so-card"));
  return { ...utils, onAnswer, slot, card, trayCards };
}

describe("slot-order scene", () => {
  it("shows every card in the tray and every slot empty, labelled for assistive technology", () => {
    const { slot, trayCards } = renderScene(week);
    expect(screen.getByRole("group", { name: "Put the days in order" })).toBeInTheDocument();
    expect(trayCards()).toHaveLength(3);
    expect(slot(1)).toHaveAccessibleName("Place 1, empty");
    expect(screen.getByRole("button", { name: "Monday, choice" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
  });

  it("places a tapped card in the tapped slot and takes it back when the filled slot is tapped", async () => {
    const user = userEvent.setup();
    const { slot, card, trayCards } = renderScene(week);
    await user.click(card("Tuesday"));
    expect(card("Tuesday")).toHaveAttribute("aria-pressed", "true");
    await user.click(slot(2));
    expect(slot(2)).toHaveAccessibleName("Place 2: Tuesday");
    expect(trayCards()).toHaveLength(2);
    expect(screen.getByRole("status")).toHaveTextContent("Placed Tuesday in place 2");
    await user.click(slot(2));
    expect(slot(2)).toHaveAccessibleName("Place 2, empty");
    expect(trayCards()).toHaveLength(3);
    expect(screen.getByRole("status")).toHaveTextContent("Took back place 2");
  });

  it("works from the keyboard (Enter and Space) like a tap", async () => {
    const user = userEvent.setup();
    const { slot, card } = renderScene(week);
    card("Wednesday").focus();
    await user.keyboard("{Enter}");
    slot(1).focus();
    await user.keyboard(" ");
    expect(slot(1)).toHaveAccessibleName("Place 1: Wednesday");
  });

  it("drops a dragged card on a slot", () => {
    const { slot, card } = renderScene(week);
    document.elementFromPoint = vi.fn(() => slot(3));
    const tuesday = card("Tuesday");
    fireEvent.pointerDown(tuesday, { clientX: 0, clientY: 0 });
    fireEvent.pointerUp(tuesday, { clientX: 120, clientY: 0 });
    expect(slot(3)).toHaveAccessibleName("Place 3: Tuesday");
  });

  it("keeps Done off until every slot is full, then submits the card ids in slot order once", async () => {
    const user = userEvent.setup();
    const { slot, card, onAnswer } = renderScene(week);
    const done = screen.getByRole("button", { name: "Done" });
    await user.click(card("Monday"));
    await user.click(slot(1));
    await user.click(card("Tuesday"));
    await user.click(slot(2));
    expect(done).toBeDisabled();
    await user.click(card("Wednesday"));
    expect(slot(3)).toHaveAccessibleName("Place 3: Wednesday");
    expect(done).toBeEnabled();
    await user.click(done);
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("d0,d1,d2");
    expect(done).toBeDisabled();
  });

  it("leaves pre-filled slots alone and puts a lone card in the one empty slot", async () => {
    const user = userEvent.setup();
    const { slot, card, trayCards, onAnswer } = renderScene(gap);
    expect(slot(1)).toHaveAccessibleName("Place 1: Monday");
    expect(slot(1)).toHaveClass("sk-slot--fixed");
    await user.click(slot(1));
    expect(trayCards()).toHaveLength(2);
    await user.click(card("Tuesday"));
    await user.click(slot(2));
    await user.click(card("Wednesday"));
    expect(slot(3)).toHaveAccessibleName("Place 3: Wednesday");
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(onAnswer).toHaveBeenCalledWith("d0,d1,d2");
  });

  it("offers a card again and again when it has copies, and submits a repeated id", async () => {
    const user = userEvent.setup();
    const { slot, trayCards, onAnswer } = renderScene(pattern);
    expect(trayCards()).toHaveLength(6);
    const pick = (id: string) => trayCards().find((c) => c.getAttribute("data-card-id") === id)!;
    await user.click(pick("k0"));
    await user.click(slot(1));
    await user.click(pick("k1"));
    await user.click(slot(2));
    await user.click(pick("k0"));
    await user.click(slot(3));
    expect(trayCards()).toHaveLength(3);
    await user.click(pick("k1"));
    expect(slot(4)).toHaveAccessibleName("Place 4: 🐶");
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("k0,k1,k0,k1");
  });

  it("lets a single card go into any zone, naming the zones", async () => {
    const user = userEvent.setup();
    const { slot, card, onAnswer } = renderScene(sky);
    expect(slot(1)).toHaveAccessibleName("Place 1 (Morning), empty");
    await user.click(card("Brush teeth"));
    await user.click(slot(2));
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("_,brush");
  });

  it("names the mistake instead of just failing", () => {
    expect(slotOrderFlaw(week, "d2,d1,d0")).toBe("scene.slot-order.reversed");
    expect(slotOrderFlaw(week, "d1,d0,d2")).toBe("scene.slot-order.swapped");
    expect(slotOrderFlaw(week, "d0,d0,d2")).toBe("scene.slot-order.wrong");
    expect(slotOrderFlaw({ ...week, hints: { reversed: "slotOrder.days.reversed" } }, "d2,d1,d0")).toBe("slotOrder.days.reversed");
    expect(slotOrderFlaw({ ...week, misses: { "d0,d2,d1": "slotOrder.days.weekend" } }, "d0,d2,d1")).toBe("slotOrder.days.weekend");
  });

  it("shows the matching hint after a wrong answer", async () => {
    const user = userEvent.setup();
    const { slot, card, rerender } = renderScene({ ...week, hints: { swapped: "slotOrder.days.order" } });
    await user.click(card("Tuesday"));
    await user.click(slot(1));
    await user.click(card("Monday"));
    await user.click(slot(2));
    await user.click(card("Wednesday"));
    await user.click(screen.getByRole("button", { name: "Done" }));
    rerender(
      <SceneView scene={{ ...week, hints: { swapped: "slotOrder.days.order" } }} label="Put the days in order" outcome="wrong" reducedMotion onAnswer={vi.fn()} />,
    );
    expect(screen.getByText("Days go in order. Which one comes next?")).toBeInTheDocument();
  });

  it("is read-only after the outcome is known", async () => {
    const user = userEvent.setup();
    const { slot, card, trayCards } = renderScene(week, { outcome: "correct" });
    await user.click(card("Monday"));
    await user.click(slot(1));
    expect(trayCards()).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
  });

  it("only pops cards when motion is allowed, and uses 44px minimum targets", () => {
    const reduced = renderScene(week, { reducedMotion: true });
    expect(reduced.trayCards().some((c) => c.classList.contains("so-card--pop"))).toBe(false);
    reduced.unmount();
    const moving = renderScene(week, { reducedMotion: false });
    expect(moving.trayCards().every((c) => c.classList.contains("so-card--pop"))).toBe(true);
    expect(moving.trayCards().every((c) => c.classList.contains("sk-target"))).toBe(true);
  });

  it("lays a chart window out as a grid of the asked-for width and lets a tapped number fill the gap (071 number-chart)", async () => {
    const user = userEvent.setup();
    const chart: SlotOrderData = {
      type: "slot-order",
      variant: "chart",
      columns: 3,
      slots: [{ id: "s0", fixed: "f1" }, { id: "s1" }, { id: "s2", fixed: "f3" }],
      cards: [
        { id: "f1", glyph: "1" },
        { id: "f3", glyph: "3" },
        { id: "t2", glyph: "2" },
      ],
      solution: ["f1", "t2", "f3"],
      layoutSeed: 1,
    };
    const { container, slot, card, onAnswer } = renderScene(chart);
    const grid = container.querySelector<HTMLElement>(".so-slots")!;
    expect(container.querySelector(".so-chart")).not.toBeNull();
    expect(grid.style.gridTemplateColumns).toContain("repeat(3,");
    await user.click(card("2")); // one gap left: the number goes straight into it
    expect(slot(2)).toHaveAccessibleName("Place 2: 2");
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(onAnswer).toHaveBeenCalledWith("f1,t2,f3");
  });

  it("leaves the slot row flexible when no column count is given", () => {
    const { container } = renderScene(week);
    expect(container.querySelector<HTMLElement>(".so-slots")!.style.gridTemplateColumns).toBe("");
  });

  it("lays the same question out the same way every time", () => {
    const a = renderScene(week);
    const first = a.trayCards().map((c) => c.dataset.cardId);
    a.unmount();
    const b = renderScene(week);
    expect(b.trayCards().map((c) => c.dataset.cardId)).toEqual(first);
  });

  it("has en and fr strings for every slot-order key", () => {
    for (const prefix of ["scene.slot-order.", "slotOrder."]) {
      const gaps = keyParityGaps(keysWithPrefix(prefix));
      expect(gaps.en).toEqual([]);
      expect(gaps.fr).toEqual([]);
    }
    for (const kind of ["reversed", "swapped", "wrong", "label"]) {
      expect(keysWithPrefix("scene.slot-order.")).toContain(`scene.slot-order.${kind}`);
    }
    expect(keysWithPrefix("slotOrder.step.").length).toBeGreaterThanOrEqual(36);
  });
});
