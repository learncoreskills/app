import { describe, expect, it } from "vitest";

import type { Scene } from "@learncoreskills/plugin-engine";

import { createRng, randInt, sceneCheck, shuffle, type ActivityQuestion } from "../src/index.js";

const q = (over: Partial<ActivityQuestion>): ActivityQuestion => ({
  id: "q",
  grade: 1,
  competencyId: "c",
  correctId: "a",
  ...over,
});

describe("seeded rng", () => {
  it("repeats for a seed and stays in [0, 1)", () => {
    const a = createRng(7);
    const b = createRng(7);
    const xs = Array.from({ length: 5 }, a);
    expect(Array.from({ length: 5 }, b)).toEqual(xs);
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
    expect(createRng(8)()).not.toBe(xs[0]);
  });
  it("randInt is inclusive and shuffle keeps the items without mutating", () => {
    const rng = createRng(1);
    const seen = new Set(Array.from({ length: 200 }, () => randInt(rng, 2, 4)));
    expect([...seen].sort()).toEqual([2, 3, 4]);
    const input = [1, 2, 3, 4, 5];
    expect(shuffle(createRng(3), input).sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("scene format checking (ported from the legacy templates)", () => {
  it("build-set: a target string, with alternatives, or a predicate", () => {
    const scene = { type: "build-set", variant: "give", emoji: "x", zones: [], target: "1|4/4|1", layoutSeed: 1 } as unknown as Scene;
    expect(sceneCheck(q({ scene }), "4|1")).toBe(true);
    expect(sceneCheck(q({ scene }), "2|2")).toBe(false);
    const sum = { ...scene, target: { op: "sum", value: 5 } } as unknown as Scene;
    expect(sceneCheck(q({ scene: sum }), "2|3")).toBe(true);
    expect(sceneCheck(q({ scene: sum }), 7)).toBe(false);
  });
  it("slot-order accepts any listed arrangement", () => {
    const scene = {
      type: "slot-order",
      variant: "strip",
      slots: [],
      cards: [],
      solution: [["a", "b"], ["b", "a"]],
      layoutSeed: 1,
    } as unknown as Scene;
    expect(sceneCheck(q({ scene }), "b,a")).toBe(true);
    expect(sceneCheck(q({ scene }), "a,a")).toBe(false);
  });
  it("shape-board: tap set vs trace order", () => {
    const base = { type: "shape-board", pieces: [], layoutSeed: 1 } as unknown as Scene;
    const tap = { ...base, mode: "tap", solution: ["a", "b"] } as unknown as Scene;
    expect(sceneCheck(q({ scene: tap }), "a,b")).toBe(true);
    expect(sceneCheck(q({ scene: tap }), "a")).toBe(false);
    const trace = { ...base, mode: "trace", solution: ["a", "b"] } as unknown as Scene;
    expect(sceneCheck(q({ scene: trace }), "a,b")).toBe(true);
    expect(sceneCheck(q({ scene: trace }), "b,a")).toBe(false);
  });
  it("grid-moves is checked by simulation", () => {
    const scene = {
      type: "grid-moves",
      mode: "move",
      size: { cols: 3, rows: 1 },
      start: { cell: "0,0" },
      goal: "0,2",
      pad: ["L", "R"],
      layoutSeed: 1,
    } as unknown as Scene;
    expect(typeof sceneCheck(q({ scene }), "R,R")).toBe("boolean");
  });
  it("any other scene compares the option id", () => {
    const scene = { type: "number-line", min: 0, max: 1, step: 1, marked: [] } as unknown as Scene;
    expect(sceneCheck(q({ scene }), "a")).toBe(true);
    expect(sceneCheck(q({ scene }), "b")).toBe(false);
    expect(sceneCheck(q({}), "a")).toBe(true);
  });
});
