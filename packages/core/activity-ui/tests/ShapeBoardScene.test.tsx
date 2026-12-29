import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { ShapeBoardScene as ShapeBoardData } from "@learncoreskills/plugin-engine";

import { keyParityGaps, keysWithPrefix } from "@web-i18n/keyParity.js";
import { shapeOutline } from "../src/art/index.js";
import { kindOf, shapeBoardFlaw } from "../src/scenes/ShapeBoardScene.js";
import { SceneView } from "../src/SceneView.js";
import type { SceneOutcome } from "../src/sceneTypes.js";

const find: ShapeBoardData = {
  type: "shape-board",
  mode: "tap",
  single: true,
  pieces: [
    { id: "c", art: "shape:circle", tone: 1 },
    { id: "s", art: "shape:square", tone: 3 },
    { id: "t", art: "shape:triangle:r180", tone: 0 },
  ],
  solution: ["c"],
  layoutSeed: 3,
};

const rects: ShapeBoardData = {
  ...find,
  single: false,
  pieces: [
    { id: "r1", art: "shape:rect:wide" },
    { id: "r2", art: "shape:rect:tall:r90" },
    { id: "q", art: "shape:square:near" },
    { id: "ci", art: "shape:circle" },
  ],
  solution: ["r1", "r2"],
};

const sides: ShapeBoardData = {
  type: "shape-board",
  mode: "tap",
  pieces: [{ id: "shape", art: "shape:triangle" }],
  parts: [
    { id: "s1", kind: "side" },
    { id: "s2", kind: "side" },
    { id: "s3", kind: "side" },
  ],
  solution: ["s1", "s2", "s3"],
  layoutSeed: 1,
};

const roundNoCorners: ShapeBoardData = {
  ...sides,
  pieces: [{ id: "shape", art: "shape:circle" }],
  parts: [],
  allowNone: true,
  solution: [],
};

const trace: ShapeBoardData = { ...sides, mode: "trace", solution: ["s2", "s1", "s3"] };

const sortBoard: ShapeBoardData = {
  type: "shape-board",
  mode: "sort",
  pieces: [
    { id: "ball", art: "solid:sphere" },
    { id: "disc", art: "shape:circle" },
  ],
  bins: [
    { id: "flat", label: "shapeBoard.bin.flat" },
    { id: "solid", label: "shapeBoard.bin.solid" },
  ],
  solution: { ball: "solid", disc: "flat" },
  layoutSeed: 2,
};

const hole: ShapeBoardData = {
  type: "shape-board",
  mode: "inset",
  pieces: [
    { id: "a", art: "shape:circle", rotation: 30 },
    { id: "b", art: "shape:square" },
  ],
  bins: [
    { id: "h1", art: "shape:square" },
    { id: "h2", art: "shape:circle" },
  ],
  solution: { a: "h2", b: "h1" },
  layoutSeed: 4,
};

const compose: ShapeBoardData = {
  type: "shape-board",
  mode: "compose",
  pieces: [
    { id: "sq1", art: "shape:square" },
    { id: "sq2", art: "shape:square" },
    { id: "ci1", art: "shape:circle" },
  ],
  bins: [
    { id: "a", art: "shape:square", x: 0, y: 0 },
    { id: "b", art: "shape:square", x: 1, y: 0 },
  ],
  solution: { a: "sq", b: "sq" },
  layoutSeed: 6,
};

const tryBoard: ShapeBoardData = {
  ...sortBoard,
  mode: "try",
  pieces: [{ id: "ball", art: "solid:sphere" }, { id: "cube", art: "solid:cube" }],
  bins: [
    { id: "rolls", label: "shapeBoard.bin.rolls" },
    { id: "stacks", label: "shapeBoard.bin.stacks" },
  ],
  solution: { ball: "rolls", cube: "stacks" },
};

function renderScene(
  scene: ShapeBoardData,
  opts: { outcome?: SceneOutcome; reducedMotion?: boolean; answer?: boolean } = {},
) {
  const onAnswer = opts.answer === false ? undefined : vi.fn();
  const utils = render(
    <SceneView
      scene={scene}
      label="Find the shapes"
      outcome={opts.outcome ?? "pending"}
      reducedMotion={opts.reducedMotion ?? true}
      {...(onAnswer && { onAnswer })}
    />,
  );
  return { ...utils, onAnswer, done: () => screen.getByRole("button", { name: "Done" }) };
}

describe("shape-board scene: tap and hunt", () => {
  it("shows each shape as a labelled button (shape name only) and submits a single tap at once", async () => {
    const user = userEvent.setup();
    const { onAnswer } = renderScene(find);
    expect(screen.getByRole("group", { name: "Find the shapes" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "triangle" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "circle" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("c");
  });

  it("picks several, then Done sends them sorted; a tap again lets go", async () => {
    const user = userEvent.setup();
    const { onAnswer, done } = renderScene(rects);
    expect(done()).toBeDisabled();
    await user.click(screen.getAllByRole("button", { name: "rectangle" })[1]!);
    await user.click(screen.getAllByRole("button", { name: "rectangle" })[0]!);
    await user.click(screen.getByRole("button", { name: "circle" }));
    await user.click(screen.getByRole("button", { name: "circle" }));
    expect(screen.getByRole("status")).toHaveTextContent("2 picked");
    await user.click(done());
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("r1,r2");
    expect(done()).toBeDisabled();
  });

  it("names a hunt object by its label and draws it where it is placed", () => {
    renderScene({
      ...rects,
      mode: "hunt",
      pieces: [
        { id: "clock", art: "shape:circle", label: "shapeBoard.object.clock", x: 20, y: 30 },
        { id: "door", art: "shape:rect:tall", label: "shapeBoard.object.door", x: 70, y: 60 },
      ],
      solution: ["clock"],
    });
    const clock = screen.getByRole("button", { name: "clock" });
    expect(clock).toHaveStyle({ left: "20%", top: "30%" });
    expect(screen.getByRole("button", { name: "door" })).toBeInTheDocument();
  });

  it("offers None when nothing may be right", async () => {
    const user = userEvent.setup();
    const { onAnswer } = renderScene({ ...rects, allowNone: true, solution: [] });
    await user.click(screen.getByRole("button", { name: "None" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("none");
  });
});

describe("shape-board scene: parts of a shape", () => {
  it("lays one target per side over the drawing, each named, and counts taps in order", async () => {
    const user = userEvent.setup();
    const { onAnswer, done, container } = renderScene(sides);
    expect(container.querySelectorAll("[data-part-id]")).toHaveLength(3);
    const side = (n: number) => screen.getByRole("button", { name: new RegExp(`^Side ${n.toString()} of 3`) });
    await user.click(side(2));
    await user.click(side(1));
    expect(side(2)).toHaveAccessibleName("Side 2 of 3, counted");
    expect(side(2)).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent("2");
    await user.click(side(3));
    await user.click(done());
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("s1,s2,s3");
  });

  it("says a side is already counted and does not count it twice", async () => {
    const user = userEvent.setup();
    const { container } = renderScene(sides);
    const first = screen.getByRole("button", { name: /^Side 1 of 3/ });
    await user.click(first);
    await user.click(first);
    expect(screen.getByRole("status")).toHaveTextContent("Already counted!");
    expect(container.querySelectorAll(".sb-part--on")).toHaveLength(1);
  });

  it("works from the keyboard", async () => {
    const user = userEvent.setup();
    renderScene(sides);
    screen.getByRole("button", { name: /^Side 3 of 3/ }).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Side 3 of 3, counted" })).toBeInTheDocument();
  });

  it("answers `none` for a round shape with no corners", async () => {
    const user = userEvent.setup();
    const { onAnswer, container } = renderScene(roundNoCorners);
    expect(container.querySelectorAll("[data-part-id]")).toHaveLength(0);
    await user.click(screen.getByRole("button", { name: "None" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("none");
  });

  it("trace keeps the order the strokes were tapped in", async () => {
    const user = userEvent.setup();
    const { onAnswer, done } = renderScene(trace);
    for (const n of [2, 1, 3]) await user.click(screen.getByRole("button", { name: new RegExp(`^Side ${n.toString()} of 3`) }));
    await user.click(done());
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("s2,s1,s3");
  });

  it("puts the corners where the drawing has them", () => {
    expect(shapeOutline("shape:triangle")!.vertices).toHaveLength(3);
    expect(shapeOutline("shape:hexagon")!.vertices).toHaveLength(6);
    expect(shapeOutline("shape:circle")).toEqual({ vertices: [], curved: true });
    const turned = shapeOutline("shape:square:r90")!.vertices;
    expect(turned[0]![0]).toBeCloseTo(88, 5);
    expect(turned[0]![1]).toBeCloseTo(12, 5);
    expect(shapeOutline("solid:cube")).toBeNull();
  });
});

describe("shape-board scene: sort, match, inset, try and compose", () => {
  const piece = (name: string) => screen.getByRole("button", { name: `${name}, choice` });
  const bin = (name: RegExp) => screen.getByRole("button", { name });

  it("sorts pieces into bins and sends the sorted id:bin pairs once every piece is in", async () => {
    const user = userEvent.setup();
    const { onAnswer, done } = renderScene(sortBoard);
    await user.click(piece("sphere"));
    await user.click(bin(/^Solid, empty/));
    expect(screen.getByRole("status")).toHaveTextContent("Put sphere in Solid");
    expect(done()).toBeDisabled();
    await user.click(piece("circle"));
    await user.click(bin(/^Flat, empty/));
    await user.click(done());
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("ball:solid,disc:flat");
  });

  it("takes a sorted piece back when its chip is tapped", async () => {
    const user = userEvent.setup();
    renderScene(sortBoard);
    await user.click(piece("sphere"));
    await user.click(bin(/^Solid, empty/));
    await user.click(screen.getByRole("button", { name: "sphere in Solid, tap to take back" }));
    expect(screen.getByRole("status")).toHaveTextContent("Took back sphere");
    expect(piece("sphere")).toBeInTheDocument();
  });

  it("fits a piece into the hole by tap or drag, replaces a hole's piece, and needs every hole filled", async () => {
    const user = userEvent.setup();
    const { onAnswer, done } = renderScene(hole);
    await user.click(piece("circle"));
    await user.click(bin(/^Spot 1, empty/));
    await user.click(bin(/^Spot 1: circle/));
    expect(piece("circle")).toBeInTheDocument();
    document.elementFromPoint = vi.fn(() => bin(/^Spot 2, empty/));
    const circle = piece("circle");
    fireEvent.pointerDown(circle, { clientX: 0, clientY: 0 });
    fireEvent.pointerUp(circle, { clientX: 100, clientY: 0 });
    expect(bin(/^Spot 2: circle/)).toBeInTheDocument();
    expect(done()).toBeDisabled();
    await user.click(piece("square"));
    expect(bin(/^Spot 1: square/)).toBeInTheDocument();
    await user.click(done());
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("a:h2,b:h1");
  });

  it("composes a bigger shape: identical pieces are interchangeable, the answer names the kind per cell", async () => {
    const user = userEvent.setup();
    const { onAnswer, done, container } = renderScene(compose);
    expect(kindOf("sq2")).toBe("sq");
    expect(container.querySelectorAll(".sb-bin-wrap")).toHaveLength(2);
    const squares = screen.getAllByRole("button", { name: "square, choice" });
    await user.click(squares[1]!);
    await user.click(bin(/^Spot 2, empty/));
    // One cell left: the next square can only mean that one.
    await user.click(screen.getByRole("button", { name: "square, choice" }));
    expect(bin(/^Spot 1: square/)).toBeInTheDocument();
    await user.click(done());
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("a:sq,b:sq");
  });

  it("try mode shows what the solid does before it is sorted, still when motion is reduced", async () => {
    const user = userEvent.setup();
    const reduced = renderScene(tryBoard, { reducedMotion: true });
    expect(screen.getByText("Tap a solid to try it.")).toBeInTheDocument();
    await user.click(piece("sphere"));
    expect(screen.getByText("sphere: Rolls")).toBeInTheDocument();
    expect(reduced.container.querySelector(".sb-ramp-solid--roll")).toBeNull();
    reduced.unmount();
    const moving = renderScene(tryBoard, { reducedMotion: false });
    await user.click(piece("sphere"));
    expect(moving.container.querySelector(".sb-ramp-solid--roll")).not.toBeNull();
  });
});

describe("shape-board scene: states", () => {
  it("is read-only once the outcome is known or no answer can be sent", async () => {
    const user = userEvent.setup();
    const { onAnswer } = renderScene(find, { outcome: "correct" });
    expect(screen.getByRole("button", { name: "circle" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "circle" }));
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("names the mistake after a wrong answer", () => {
    expect(shapeBoardFlaw(find, "s")).toBe("scene.shape-board.wrong");
    expect(shapeBoardFlaw({ ...find, hints: { wrong: "shapeBoard.cue.circle" } }, "s")).toBe("shapeBoard.cue.circle");
    expect(shapeBoardFlaw({ ...find, hints: { wrong: "shapeBoard.cue.circle" }, misses: { s: "shapeBoard.squareVsRect" } }, "s")).toBe(
      "shapeBoard.squareVsRect",
    );
  });

  it("shows the hint for a wrong answer", async () => {
    const user = userEvent.setup();
    const scene = { ...find, single: false, misses: { s: "scene.shape-board.wrong" } };
    const { rerender, done } = renderScene(scene);
    await user.click(screen.getByRole("button", { name: "square" }));
    await user.click(done());
    rerender(<SceneView scene={scene} label="Find the shapes" outcome="wrong" reducedMotion onAnswer={vi.fn()} />);
    expect(screen.getByText("Not quite. Look at the shapes again.")).toBeInTheDocument();
  });

  it("uses 44px-minimum targets, lays out the same way every time, and has en and fr strings", () => {
    const a = renderScene(rects);
    const first = Array.from(a.container.querySelectorAll<HTMLElement>(".sb-piece")).map((p) => p.dataset.pieceId);
    expect(a.container.querySelectorAll(".sb-piece.sk-target")).toHaveLength(4);
    a.unmount();
    const b = renderScene(rects);
    expect(Array.from(b.container.querySelectorAll<HTMLElement>(".sb-piece")).map((p) => p.dataset.pieceId)).toEqual(first);
    const gaps = keyParityGaps(keysWithPrefix("scene.shape-board."));
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });
});
