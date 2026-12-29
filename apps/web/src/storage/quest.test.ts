import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CAPTAIN } from "../domain/sea/captain.js";
import { befriend, deleteQuest, emptyQuest, getQuest, questForExport, questKey, recordRound, restoreQuest, sanitizeQuest, subscribeQuest, updateQuest } from "./quest.js";

const CHILD = "quest-child";
const round = (correct: number) => recordRound(CHILD, "G2", "darts", { correct, total: 10 });

beforeEach(() => {
  window.localStorage.clear();
  deleteQuest(CHILD);
});
afterEach(() => vi.restoreAllMocks());

describe("star record (095 BUG-1)", () => {
  it.each([0, 1, 5, 8, 10])("a finished round with %i right out of 10 leaves a star that survives a reload", (correct) => {
    const earned = round(correct);
    expect(earned).toBeGreaterThanOrEqual(1);
    const saved = JSON.parse(window.localStorage.getItem(questKey(CHILD))!) as unknown;
    expect(sanitizeQuest(saved).stars).toEqual({ "G2/darts": earned });
  });

  it("never takes a star back for a lower score", () => {
    round(10);
    round(0);
    expect(getQuest(CHILD).stars["G2/darts"]).toBe(3);
  });

  it("tells every screen at once", () => {
    const heard = vi.fn();
    const stop = subscribeQuest(heard);
    round(5);
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
  });

  it("keeps the game playable when the device cannot save", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    round(8);
    expect(getQuest(CHILD).stars["G2/darts"]).toBe(3);
  });
});

describe("friends", () => {
  it("join once, grow, and never shrink", () => {
    updateQuest(CHILD, (q) => befriend(q, "zwip", 3));
    updateQuest(CHILD, (q) => befriend(q, "zwip", 2));
    expect(getQuest(CHILD)).toMatchObject({ friends: ["zwip"], crew: ["zwip"], friendLooks: { zwip: 3 } });
    restoreQuest(CHILD, { ...emptyQuest(), friends: ["zwip"], friendLooks: { zwip: 1, tizon: 4, dragon: 2, plouf: 9 } });
    expect(getQuest(CHILD).friendLooks).toEqual({ zwip: 3, tizon: 4 });
  });

  it("counts the rounds that brought no new star, until one does", () => {
    for (let i = 0; i < 3; i += 1) recordRound(CHILD, "G2", "darts", { correct: 1, total: 10 });
    // The first round won a star; the two after it did not.
    expect(getQuest(CHILD).tries).toEqual({ "G2/darts": 2 });
    recordRound(CHILD, "G2", "darts", { correct: 10, total: 10 });
    expect(getQuest(CHILD).tries).toEqual({});
  });
});

describe("export, restore and delete", () => {
  it("has nothing to export for a child who never played", () => expect(questForExport(CHILD)).toBeNull());

  it("restores a quest and keeps the best of both", () => {
    const file = { ...emptyQuest(), captain: DEFAULT_CAPTAIN, stars: { "G2/darts": 1, "G2/stones": 3 }, friends: ["plouf"], crew: ["plouf"] };
    round(10);
    updateQuest(CHILD, (q) => ({ ...q, friends: ["tizon"], crew: ["tizon"] }));
    restoreQuest(CHILD, JSON.parse(JSON.stringify(file)));
    expect(getQuest(CHILD)).toMatchObject({ captain: DEFAULT_CAPTAIN, stars: { "G2/darts": 3, "G2/stones": 3 }, friends: ["plouf", "tizon"], crew: ["plouf"] });
  });

  it("drops whatever it does not know, without failing", () => {
    expect(sanitizeQuest({ version: 1, stars: { a: 9, b: 2 }, friends: ["dragon", "zwip"], crew: ["tizon"], reviews: [null, 3], captain: { skin: 99 } })).toMatchObject({
      stars: { b: 2 },
      friends: ["zwip"],
      crew: [],
      away: ["dragon"],
      reviews: [],
      captain: DEFAULT_CAPTAIN,
    });
    for (const bad of [null, "x", [], { version: 7 }]) expect(sanitizeQuest(bad)).toEqual(emptyQuest());
    window.localStorage.setItem(questKey(CHILD), "{not json");
    expect(getQuest(CHILD)).toEqual(emptyQuest());
  });

  it("keeps friends from a subject it does not know through a save and a restore, and greets them once it does", () => {
    window.localStorage.setItem(questKey(CHILD), JSON.stringify({ ...emptyQuest(), friends: ["tizon", "dragon"], crew: ["dragon", "tizon"] }));
    expect(getQuest(CHILD)).toMatchObject({ friends: ["tizon"], crew: ["tizon"], away: ["dragon"] });
    round(5);
    expect(JSON.parse(window.localStorage.getItem(questKey(CHILD))!)).toMatchObject({ away: ["dragon"] });
    restoreQuest(CHILD, { ...emptyQuest(), friends: ["griffin"] });
    expect(getQuest(CHILD)).toMatchObject({ friends: ["tizon"], away: ["griffin", "dragon"] });
    expect(sanitizeQuest({ version: 1, friends: ["tizon"], away: ["zwip", "<b>", 4] })).toMatchObject({ friends: ["tizon", "zwip"], away: [] });
  });

  it("goes away with the child", () => {
    round(5);
    deleteQuest(CHILD);
    expect(window.localStorage.getItem(questKey(CHILD))).toBeNull();
    expect(getQuest(CHILD)).toEqual(emptyQuest());
  });

  it("keeps how far the creatures have grown: never smaller, and look 1 for an older or unreadable file", () => {
    updateQuest(CHILD, (q) => ({ ...q, friends: ["tizon"], look: 3 }));
    restoreQuest(CHILD, { ...emptyQuest(), look: 2 });
    expect(getQuest(CHILD).look).toBe(3);
    restoreQuest(CHILD, { ...emptyQuest(), look: 5 });
    expect(getQuest(CHILD).look).toBe(5);
    for (const look of [undefined, 0, 8, "2"]) expect(sanitizeQuest({ ...emptyQuest(), look }).look).toBe(1);
  });
});
