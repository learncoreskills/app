import { describe, expect, it } from "vitest";

import {
  buildSetMatches,
  clockTimeMatches,
  encodeClockTime,
  encodeNumberChartCell,
  numberChartPaintMatches,
  numberChartPatchMatches,
  decodeBuildSet,
  decodeGridMoves,
  gridCellId,
  gridMovesMatches,
  parseGridCell,
  simulateGridMoves,
  decodeIdSet,
  decodeSlotOrder,
  encodeBuildSet,
  encodeGridMoves,
  encodeIdSet,
  encodeMeasureCompare,
  encodeShapeSort,
  encodeSlotOrder,
  encodeTapCount,
  encodeShapeTap,
  encodeShapeTrace,
  SHAPE_NONE,
  shapeBoardMatches,
  shapeTraceMatches,
  slotOrderMatches,
} from "../src/index.js";

describe("scene answer encodings", () => {
  it("build-set: counts per zone, | joined, round-trips", () => {
    expect(encodeBuildSet([3, 2])).toBe("3|2");
    expect(decodeBuildSet("3|2")).toEqual([3, 2]);
    expect(encodeBuildSet([7])).toBe("7");
  });

  it("build-set: exact target or sum/eq predicate", () => {
    expect(buildSetMatches("3|2", "3|2")).toBe(true);
    expect(buildSetMatches("2|3", "3|2")).toBe(false);
    expect(buildSetMatches("2|3", { op: "sum", value: 5 })).toBe(true);
    expect(buildSetMatches("2|4", { op: "sum", value: 5 })).toBe(false);
    expect(buildSetMatches("5", { op: "eq", value: 5 })).toBe(true);
    expect(buildSetMatches("5|0", { op: "eq", value: 5 })).toBe(false);
    expect(buildSetMatches("x", { op: "sum", value: 5 })).toBe(false);
  });

  it("slot-order: ids in slot order with _ for empty, ties allowed", () => {
    expect(encodeSlotOrder(["mon", null, "wed", undefined])).toBe("mon,_,wed,_");
    expect(decodeSlotOrder("mon,_,wed")).toEqual(["mon", null, "wed"]);
    expect(slotOrderMatches("a,b,c", ["a", "b", "c"])).toBe(true);
    expect(slotOrderMatches("a,c,b", ["a", "b", "c"])).toBe(false);
    expect(slotOrderMatches("a,c,b", [["a", "b", "c"], ["a", "c", "b"]])).toBe(true);
    expect(slotOrderMatches("a,_,c", ["a", "b", "c"])).toBe(false);
  });

  it("id sets are sorted, deduplicated and order independent", () => {
    expect(encodeIdSet(["c", "a", "b", "a"])).toBe("a,b,c");
    expect(encodeIdSet([])).toBe("");
    expect(decodeIdSet("a,b")).toEqual(["a", "b"]);
    expect(decodeIdSet("")).toEqual([]);
  });

  it("shape-board: set answers and sorted id:bin pairs", () => {
    expect(encodeShapeSort({ s2: "round", s1: "pointy" })).toBe("s1:pointy,s2:round");
    expect(shapeBoardMatches("s1,s2", ["s2", "s1"])).toBe(true);
    expect(shapeBoardMatches("s1", ["s2", "s1"])).toBe(false);
    expect(shapeBoardMatches("s1:a,s2:b", { s2: "b", s1: "a" })).toBe(true);
    expect(encodeShapeTap([])).toBe(SHAPE_NONE);
    expect(shapeBoardMatches("none", [])).toBe(true);
    expect(shapeBoardMatches("s1", [])).toBe(false);
    expect(encodeShapeTrace(["b", "a"])).toBe("b,a");
    expect(shapeTraceMatches("b,a", ["b", "a"])).toBe(true);
    expect(shapeTraceMatches("a,b", ["b", "a"])).toBe(false);
  });

  it("grid-moves, measure-compare and tap-count", () => {
    expect(encodeGridMoves(["U", "R", "R", "D"])).toBe("URRD");
    expect(decodeGridMoves("URxD")).toEqual(["U", "R", "D"]);
    expect(encodeMeasureCompare("same")).toBe("same");
    expect(encodeTapCount(4)).toBe("4");
  });

  it("grid-moves: cells, simulation and any valid route", () => {
    expect(gridCellId(0, 0)).toBe("a1");
    expect(gridCellId(2, 1)).toBe("c2");
    expect(parseGridCell("c2")).toEqual({ row: 2, col: 1 });
    expect(parseGridCell("??")).toBeNull();
    const grid = { size: { cols: 3, rows: 3 }, start: { cell: "a1" }, obstacles: ["a2"] };
    expect(simulateGridMoves(grid, "DR")).toEqual({ path: ["a1", "b1", "b2"], end: "b2", stopped: null });
    expect(simulateGridMoves(grid, "R").stopped).toBe("obstacle");
    expect(simulateGridMoves(grid, "UL").stopped).toBe("wall");
    expect(simulateGridMoves(grid, "DX").stopped).toBe("invalid");
    expect(simulateGridMoves({ size: grid.size }, "R").end).toBe("a2");
    const route = { ...grid, mode: "route" as const, goal: "b2" };
    expect(gridMovesMatches("DR", route)).toBe(true);
    expect(gridMovesMatches("DDUR", route)).toBe(true);
    expect(gridMovesMatches("RD", route)).toBe(false);
    expect(gridMovesMatches("D", route)).toBe(false);
    expect(gridMovesMatches("", route)).toBe(false);
    const paint = { ...grid, mode: "paint" as const, goal: ["c1", "a3"] };
    expect(gridMovesMatches("a3,c1", paint)).toBe(true);
    expect(gridMovesMatches("a3", paint)).toBe(false);
    const find = { ...grid, mode: "place" as const, goal: ["b1", "b3"] };
    expect(gridMovesMatches("b3:cat", find)).toBe(true);
    expect(gridMovesMatches("c3:cat", find)).toBe(false);
    expect(gridMovesMatches("b1:cat,b3:cat", find)).toBe(false);
    const copy = { ...grid, mode: "place" as const, model: { a1: "x", a2: "y" } };
    expect(gridMovesMatches("a1:x,a2:y", copy)).toBe(true);
    expect(gridMovesMatches("a1:y,a2:x", copy)).toBe(false);
  });
});

describe("clock-face and number-chart answer encodings (072)", () => {
  it("encodeClockTime writes H:MM with a padded minute", () => {
    expect(encodeClockTime(3, 30)).toBe("3:30");
    expect(encodeClockTime(12, 5)).toBe("12:05");
    expect(encodeClockTime(9, 0)).toBe("9:00");
  });

  it("clockTimeMatches accepts only exactly that time", () => {
    expect(clockTimeMatches("3:30", 3, 30)).toBe(true);
    expect(clockTimeMatches("12:05", 12, 5)).toBe(true);
    expect(clockTimeMatches("3:30", 3, 35)).toBe(false);
    expect(clockTimeMatches("4:30", 3, 30)).toBe(false);
    expect(clockTimeMatches("3:5", 3, 5)).toBe(false);
    expect(clockTimeMatches("", 3, 30)).toBe(false);
  });

  it("number-chart slide answers with the cell number", () => {
    expect(encodeNumberChartCell(44)).toBe("44");
  });

  it("number-chart patch matches the placed numbers in blanks order, '_' for an empty blank", () => {
    expect(numberChartPatchMatches(encodeSlotOrder(["3", "7"]), [3, 7])).toBe(true);
    expect(numberChartPatchMatches("7,3", [3, 7])).toBe(false);
    expect(numberChartPatchMatches(encodeSlotOrder(["3", null]), [3, 7])).toBe(false);
  });

  it("number-chart paint matches the painted set regardless of tap order", () => {
    expect(numberChartPaintMatches(encodeIdSet(["20", "10"]), [10, 20])).toBe(true);
    expect(numberChartPaintMatches(encodeIdSet(["10"]), [10, 20])).toBe(false);
    expect(numberChartPaintMatches(encodeIdSet(["10", "20", "30"]), [10, 20])).toBe(false);
  });
});
