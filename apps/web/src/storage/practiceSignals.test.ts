import { beforeEach, describe, expect, it, vi } from "vitest";

import { disableSignals, enableSignals, loadSignals, markConfusing, MAX_SIGNAL_ITEMS, recordAbandoned, signalsKey } from "./practiceSignals.js";

const item = (n: number) => ({ itemId: `add-2-${n}`, seed: n, level: "2", activityId: "add", competencyId: "math.add" });

beforeEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("practiceSignals", () => {
  it("is off by default and records nothing while off", () => {
    markConfusing("child-1", item(1));
    recordAbandoned("child-1", item(1));
    expect(loadSignals("child-1")).toBeNull();
    expect(window.localStorage.length).toBe(0);
  });

  it("records each item once while on, and keeps the pseudonym when turned on again", () => {
    expect(enableSignals("child-1")).toBe(true);
    const { pseudonym } = loadSignals("child-1")!;
    // "child-1" has letters outside 0-9a-f, so it can never occur inside a random UUID: the check cannot flake.
    expect(pseudonym).not.toContain("child-1");
    markConfusing("child-1", item(1));
    markConfusing("child-1", item(1));
    recordAbandoned("child-1", item(2));
    enableSignals("child-1");
    expect(loadSignals("child-1")).toMatchObject({ pseudonym, confusing: [{ itemId: "add-2-1" }], abandoned: [{ itemId: "add-2-2" }] });
    expect(loadSignals("child-2")).toBeNull();
  });

  it("caps each list, dropping the oldest", () => {
    enableSignals("child-1");
    for (let n = 0; n <= MAX_SIGNAL_ITEMS; n++) markConfusing("child-1", item(n));
    const { confusing } = loadSignals("child-1")!;
    expect(confusing).toHaveLength(MAX_SIGNAL_ITEMS);
    expect(confusing[0]!.itemId).toBe("add-2-1");
  });

  it("deletes everything when turned off", () => {
    enableSignals("child-1");
    markConfusing("child-1", item(1));
    disableSignals("child-1");
    expect(window.localStorage.getItem(signalsKey("child-1"))).toBeNull();
  });

  it("treats a broken or foreign record as off", () => {
    for (const text of ["not json", "null", '{"version":2}', '{"version":1,"pseudonym":"p"}']) {
      window.localStorage.setItem(signalsKey("child-1"), text);
      expect(loadSignals("child-1")).toBeNull();
    }
  });

  it("reports a storage failure instead of throwing", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(enableSignals("child-1")).toBe(false);
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(() => disableSignals("child-1")).not.toThrow();
  });
});
