import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as ui from "../src/index.js";
import { COUNT_PATH_HOP_MS, sceneFeedbackHoldMs } from "../src/sceneTiming.js";
import { linedPoint, scatterPoints, seededRandom, shuffled } from "../src/seededLayout.js";
import { useFlash } from "../src/useFlash.js";
import { prefersReducedMotion, useReducedMotion } from "../src/useReducedMotion.js";
import { artLabelKey, parseArtKey, shapeOutline } from "../src/art/index.js";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("package entry", () => {
  it("exports the scene view, hooks and the translation injection", () => {
    expect(ui.ACTIVITY_UI_PACKAGE).toBe("@learncoreskills/activity-ui");
    expect(typeof ui.SceneView).toBe("function");
    expect(typeof ui.setUiTranslation).toBe("function");
  });
});

describe("sceneFeedbackHoldMs", () => {
  it("is 0 for no scene and for scenes whose feedback fits the default delay", () => {
    expect(sceneFeedbackHoldMs({})).toBe(0);
    expect(sceneFeedbackHoldMs({ scene: { type: "counters" } })).toBe(0);
  });
  it("covers the frog hopping a count-path both ways", () => {
    const scene = { type: "count-path", paths: [{ optionId: "a", numbers: [1, 2, 3] }, { optionId: "b", numbers: [1] }] };
    expect(sceneFeedbackHoldMs({ scene } as never)).toBe(2 * 3 * COUNT_PATH_HOP_MS + 700 + 900);
    expect(sceneFeedbackHoldMs({ scene: { type: "count-path", paths: [] } as never })).toBe(700 + 900);
  });
});

describe("seeded layout", () => {
  it("is stable for a seed", () => {
    expect(seededRandom(5)()).toBe(seededRandom(5)());
    expect(shuffled([1, 2, 3, 4], seededRandom(2)).sort()).toEqual([1, 2, 3, 4]);
  });
  it("scatters distinct points inside the field", () => {
    expect(scatterPoints(0, seededRandom(1))).toEqual([]);
    const pts = scatterPoints(9, seededRandom(1));
    expect(pts).toHaveLength(9);
    expect(new Set(pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`)).size).toBe(9);
    expect(pts.every((p) => p.x > 0 && p.x < 100 && p.y > 0 && p.y < 100)).toBe(true);
  });
  it("lines groups up one row each, columns aligned", () => {
    expect(linedPoint(0, 2, 0, 4).x).toBe(linedPoint(1, 2, 0, 4).x);
    expect(linedPoint(0, 2, 0, 4).y).toBeLessThan(linedPoint(1, 2, 0, 4).y);
    expect(Number.isFinite(linedPoint(0, 1, 0, 0).x)).toBe(true);
  });
});

describe("useFlash", () => {
  it("hides content after flashMs until feedback reveals it", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ reveal }) => useFlash(500, reveal), { initialProps: { reveal: false } });
    expect(result.current).toBe(false);
    act(() => void vi.advanceTimersByTime(500));
    expect(result.current).toBe(true);
    rerender({ reveal: true });
    expect(result.current).toBe(false);
  });
  it("never hides without flashMs or under reduced motion", () => {
    vi.useFakeTimers();
    const none = renderHook(() => useFlash(undefined, false));
    const reduced = renderHook(() => useFlash(100, false, true));
    act(() => void vi.advanceTimersByTime(1000));
    expect(none.result.current).toBe(false);
    expect(reduced.result.current).toBe(false);
  });
});

describe("reduced motion", () => {
  it("is on when the environment cannot tell (no matchMedia)", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(prefersReducedMotion()).toBe(true);
    expect(renderHook(() => useReducedMotion()).result.current).toBe(true);
  });
  it("follows the media query live", () => {
    let listener: () => void = () => {};
    const mql = {
      matches: false,
      addEventListener: (_e: string, l: () => void) => (listener = l),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("matchMedia", () => mql);
    const { result, unmount } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
    mql.matches = true;
    act(() => listener());
    expect(result.current).toBe(true);
    unmount();
    expect(mql.removeEventListener).toHaveBeenCalled();
  });
});

describe("art keys and outlines", () => {
  it("parses every family and rejects malformed keys", () => {
    expect(parseArtKey("shape:rect:wide")).toMatchObject({ family: "shape", name: "rect", stretch: "wide" });
    expect(parseArtKey("solid:cone")).toMatchObject({ family: "solid", name: "cone" });
    expect(parseArtKey("vessel:tall:f50")).toMatchObject({ family: "vessel", fill: 50 });
    expect(parseArtKey("vessel:tall:f500")).toMatchObject({ fill: 100 });
    expect(parseArtKey("vessel:tall")).toMatchObject({ fill: 0 });
    expect(parseArtKey("char:bear")).toMatchObject({ family: "char", name: "bear" });
    expect(parseArtKey("bar:pencil:3:o1")).toMatchObject({ family: "bar", length: 3, offset: 1 });
    expect(parseArtKey("bar:pencil:3")).toMatchObject({ offset: 0 });
    for (const bad of ["bar:pencil:1", "bar:pencil:3:o9", "bar:pencil:3:x", "bar:pencil:9:o3", "bar:nope:3", "thing:apple:extra", "nope:x", "shape:nope", "solid:nope", "char:nope", "vessel:nope", "balance:nope"]) {
      expect(parseArtKey(bad)).toBeNull();
    }
  });
  it("names an art key for assistive technology", () => {
    expect(typeof artLabelKey("shape:rect:wide")).toBe("string");
    expect(typeof artLabelKey("solid:cone")).toBe("string");
  });
  it("computes outlines: polygons, rotated and stretched, and curved shapes", () => {
    expect(shapeOutline("solid:cone")).toBeNull();
    expect(shapeOutline("shape:circle")).toEqual({ vertices: [], curved: true });
    expect(shapeOutline("shape:oval")).toEqual({ vertices: [], curved: true });
    expect(shapeOutline("shape:star")).toBeNull();
    const plain = shapeOutline("shape:rect");
    expect(plain?.curved).toBe(false);
    expect(plain?.vertices.length).toBe(4);
    expect(shapeOutline("shape:rect:tall")?.vertices).not.toEqual(plain?.vertices);
    expect(shapeOutline("shape:rect:wide")?.vertices).not.toEqual(plain?.vertices);
    expect(shapeOutline("shape:triangle")?.vertices.length).toBe(3);
  });
});
