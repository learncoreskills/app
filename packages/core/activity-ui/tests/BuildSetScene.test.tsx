import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { BuildSetScene as BuildSetData } from "@learncoreskills/plugin-engine";

import { keyParityGaps, keysWithPrefix } from "@web-i18n/keyParity.js";
import { buildSetFlaw, nextZoneId, zoneCounts } from "../src/scenes/BuildSetScene.js";
import { SceneView } from "../src/SceneView.js";
import type { SceneOutcome } from "../src/sceneTypes.js";

const items = (zone: string, n: number, prefix = zone) =>
  Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}`, glyph: "🍎", zone }));

const give: BuildSetData = {
  type: "build-set",
  variant: "give",
  emoji: "🍎",
  items: items("pile", 6),
  zones: [
    { id: "pile", kind: "pile" },
    { id: "plate", kind: "plate" },
  ],
  target: "3|3",
  showCount: true,
  layoutSeed: 9,
};

const combine: BuildSetData = {
  type: "build-set",
  variant: "combine",
  emoji: "🍎",
  items: [...items("a", 3), ...items("b", 2)],
  zones: [
    { id: "a", kind: "tray" },
    { id: "b", kind: "tray" },
    { id: "all", kind: "tray" },
  ],
  target: { op: "eq", value: 5 },
  layoutSeed: 3,
};

function renderScene(
  scene: BuildSetData,
  opts: { outcome?: SceneOutcome; reducedMotion?: boolean; answer?: boolean } = {},
) {
  const onAnswer = opts.answer === false ? undefined : vi.fn();
  const utils = render(
    <SceneView
      scene={scene}
      label="Give three apples"
      outcome={opts.outcome ?? "pending"}
      reducedMotion={opts.reducedMotion ?? true}
      {...(onAnswer && { onAnswer })}
    />,
  );
  const pieces = () => Array.from(utils.container.querySelectorAll<HTMLElement>(".bs-item"));
  const zone = (name: RegExp) => screen.getByRole("group", { name });
  return { ...utils, onAnswer, pieces, zone };
}

describe("build-set scene", () => {
  it("shows every item in its starting zone, labelled for assistive technology", () => {
    const { pieces, zone } = renderScene(give);
    expect(screen.getByRole("group", { name: "Give three apples" })).toBeInTheDocument();
    expect(pieces()).toHaveLength(6);
    expect(zone(/^Pile: 6/)).toBeInTheDocument();
    expect(zone(/^Plate: 0/)).toBeInTheDocument();
    expect(pieces().every((p) => p.getAttribute("aria-label") === "Item, in Pile")).toBe(true);
  });

  it("moves a tapped item to the next zone, brings a placed one back, and counts", async () => {
    const user = userEvent.setup();
    const { pieces, zone, container } = renderScene(give);
    await user.click(pieces()[0]!);
    await user.click(pieces()[0]!);
    expect(zone(/^Plate: 2/)).toBeInTheDocument();
    expect(container.querySelector(".bs-zone--plate .bs-zone-count")).toHaveTextContent("2");
    const onPlate = container.querySelector<HTMLElement>(".bs-zone--plate .bs-item")!;
    await user.click(onPlate);
    expect(zone(/^Plate: 1/)).toBeInTheDocument();
    expect(zone(/^Pile: 5/)).toBeInTheDocument();
  });

  it("works from the keyboard (Enter and Space) like a tap", async () => {
    const user = userEvent.setup();
    const { pieces, zone, container } = renderScene(give);
    pieces()[0]!.focus();
    await user.keyboard("{Enter}");
    expect(zone(/^Plate: 1/)).toBeInTheDocument();
    container.querySelector<HTMLElement>(".bs-zone--plate .bs-item")!.focus();
    await user.keyboard(" ");
    expect(zone(/^Plate: 0/)).toBeInTheDocument();
  });

  it("enables the one Done button only after a move, and submits the per-zone counts once", async () => {
    const user = userEvent.setup();
    const { pieces, onAnswer } = renderScene(give);
    const done = screen.getByRole("button", { name: "Done" });
    expect(done).toBeDisabled();
    for (let i = 0; i < 3; i++) await user.click(pieces()[0]!);
    expect(done).toBeEnabled();
    await user.click(done);
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("3|3");
    expect(done).toBeDisabled();
  });

  it("merges two trays into the last zone and sends an item back to its own tray", async () => {
    const user = userEvent.setup();
    const { container } = renderScene(combine);
    for (const piece of Array.from(container.querySelectorAll<HTMLElement>(".bs-item"))) await user.click(piece);
    const zoneItems = () => Array.from(container.querySelectorAll(".bs-zone")).map((z) => z.querySelectorAll<HTMLElement>(".bs-item"));
    expect(zoneItems().map((z) => z.length)).toEqual([0, 0, 5]);
    await user.click(zoneItems()[2]![0]!);
    expect(zoneItems().map((z) => z.length).reduce((a, b) => a + b, 0)).toBe(5);
    expect(zoneItems()[2]).toHaveLength(4);
  });

  it("deals round-robin to the friend with the fewest, and respects capacity", () => {
    const deal: BuildSetData = {
      type: "build-set",
      variant: "deal",
      emoji: "🍪",
      items: items("pile", 4),
      zones: [
        { id: "pile", kind: "pile" },
        { id: "p1", kind: "person", capacity: 2 },
        { id: "p2", kind: "person", capacity: 2 },
      ],
      layoutSeed: 1,
    };
    const piece = { id: "pile0", glyph: "🍪", home: "pile" };
    expect(nextZoneId(deal, piece, { pile0: "pile", pile1: "pile" })).toBe("p1");
    expect(nextZoneId(deal, piece, { pile0: "pile", pile1: "p1" })).toBe("p2");
    expect(nextZoneId(deal, piece, { pile0: "pile", pile1: "p1", pile2: "p1", pile3: "p2" })).toBe("p2");
    expect(nextZoneId(deal, { ...piece, id: "pile1" }, { pile0: "pile", pile1: "p1" })).toBe("pile");
    expect(zoneCounts(deal, { a: "p1", b: "p1", c: "pile" })).toEqual([1, 2, 0]);
  });

  it("names the mistake instead of just failing", () => {
    expect(buildSetFlaw(give, "4|2", [6, 0])).toBe("offByOne");
    expect(buildSetFlaw(give, "5|1", [6, 0])).toBe("tooFew");
    expect(buildSetFlaw(give, "1|5", [6, 0])).toBe("tooMany");
    expect(buildSetFlaw(give, "3|3", [6, 0])).toBeNull();
    expect(buildSetFlaw(combine, "0|0|3", [3, 2, 0])).toBe("onlyOne");
    expect(buildSetFlaw({ ...combine, target: { op: "sum", value: 5 } }, "1|1|1", [3, 2, 0])).toBe("tooFew");
  });

  it("shows the matching hint after a wrong answer", async () => {
    const user = userEvent.setup();
    const { pieces, rerender } = renderScene(give);
    await user.click(pieces()[0]!);
    await user.click(screen.getByRole("button", { name: "Done" }));
    rerender(<SceneView scene={give} label="Give three apples" outcome="wrong" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByText("Not enough yet. Add some more!")).toBeInTheDocument();
  });

  it("is read-only after the outcome is known", async () => {
    const user = userEvent.setup();
    const { pieces, zone } = renderScene(give, { outcome: "correct" });
    await user.click(pieces()[0]!);
    expect(zone(/^Plate: 0/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
  });

  it("only hops when motion is allowed, and uses 48px minimum targets", () => {
    const reduced = renderScene(give, { reducedMotion: true });
    expect(reduced.pieces().some((p) => p.classList.contains("bs-item--hop"))).toBe(false);
    reduced.unmount();
    const moving = renderScene(give, { reducedMotion: false });
    expect(moving.pieces().every((p) => p.classList.contains("bs-item--hop"))).toBe(true);
    expect(moving.pieces().every((p) => p.classList.contains("sk-target"))).toBe(true);
  });

  it("lays the same question out the same way every time", () => {
    const a = renderScene(combine);
    const first = a.pieces().map((p) => p.dataset.pieceId);
    a.unmount();
    const b = renderScene(combine);
    expect(b.pieces().map((p) => p.dataset.pieceId)).toEqual(first);
  });

  it("has en and fr strings for every build-set key", () => {
    const gaps = keyParityGaps(keysWithPrefix("scene.build-set."));
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
    for (const kind of ["tooFew", "tooMany", "offByOne", "onlyOne", "wrong", "zone.pile", "zone.plate"]) {
      expect(keysWithPrefix("scene.build-set.")).toContain(`scene.build-set.${kind}`);
    }
  });
});
