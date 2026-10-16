import { describe, expect, it } from "vitest";

import { keyParityGaps, keysWithPrefix } from "./keyParity.js";
import { artLabelKey, BALANCE_NAMES, CHAR_NAMES, THING_NAMES, SHAPE_NAMES, SOLID_NAMES, VESSEL_NAMES } from "../activity-engine/art/index.js";

describe("keyParityGaps", () => {
  it("finds the shared scene namespace complete in en and fr", () => {
    const keys = keysWithPrefix("scene.");
    expect(keys.length).toBeGreaterThan(20);
    const gaps = keyParityGaps(keys);
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });

  it("covers every shared misconception kind and one label per new scene type", () => {
    for (const kind of ["tooFew", "tooMany", "offByOne", "order", "mirror", "spacing", "sameButDifferent"]) {
      expect(keysWithPrefix("scene.flaw.")).toContain(`scene.flaw.${kind}`);
    }
    for (const type of ["build-set", "slot-order", "shape-board", "grid-moves", "measure-compare", "clock-face", "number-chart"]) {
      expect(keysWithPrefix(`scene.${type}.`)).toContain(`scene.${type}.label`);
    }
  });

  it("has an en and fr accessible name for every art key", () => {
    const keys = [
      ...SHAPE_NAMES.flatMap((n) => [`shape:${n}`, `shape:${n}:near`]),
      ...SOLID_NAMES.map((n) => `solid:${n}`),
      ...VESSEL_NAMES.map((n) => `vessel:${n}`),
      ...BALANCE_NAMES.map((n) => `balance:${n}`),
      ...CHAR_NAMES.map((n) => `char:${n}`),
      ...THING_NAMES.map((n) => `thing:${n}`),
    ].map((a) => artLabelKey(a)!);
    expect(keys.every((k) => k !== null)).toBe(true);
    const gaps = keyParityGaps(keys);
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });

  it("reports a missing or blank key per locale", () => {
    const gaps = keyParityGaps(["scene.button.done", "no.such.key"]);
    expect(gaps.en).toEqual(["no.such.key"]);
    expect(gaps.fr).toEqual(["no.such.key"]);
  });
});
