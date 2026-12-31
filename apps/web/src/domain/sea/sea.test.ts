import { beforeEach, describe, expect, it } from "vitest";

import { LANDMARK_IDS } from "../../components/sea/drawings/Landmark.js";
import { seaEn, seaFr } from "../../i18n/seaStrings.js";
import { deriveAtlas, type Atlas, type AtlasCountry } from "../../report/atlasModel.js";
import { allCompetencies } from "../curriculum/curriculum.js";
import { friendCard, friendLook, huntStop, keepsakes, stepsOf } from "./friendQuest.js";
import { DRAWN, LOOKS, lookAt } from "./growth.js";
import { nextStep, recommendedStop, stepAfterRound, stopsAt } from "./questLogic.js";
import { firstSea, neighbour } from "./seaWorlds.js";
import { starsForRound } from "./stars.js";

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a: string, share: number, b: string) => rgb(a).map((v, i) => v * share + rgb(b)[i]! * (1 - share));
const luminance = (c: number[]) => c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i]!, 0);
const contrast = (a: number[], b: number[]) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

describe("star rule (095 BUG-1, ONE-4)", () => {
  it.each([
    [0, 1],
    [1, 1],
    [4, 1],
    [5, 2],
    [7, 2],
    [8, 3],
    [10, 3],
  ])("%i right out of 10 gives %i", (correct, stars) => expect(starsForRound(correct, 10)).toBe(stars));

  it("keeps the third star for a round without help", () => {
    expect(starsForRound(10, 10, true)).toBe(2);
    expect(starsForRound(2, 10, true)).toBe(1);
  });
});

describe("the sixteen worlds as data", () => {
  it("has one landmark and one name for every world, and nothing left over", () => {
    const ids = firstSea().worlds.map((w) => w.id).sort();
    expect([...LANDMARK_IDS].sort()).toEqual(ids);
    for (const id of ids) expect(seaEn).toHaveProperty([`sea.tip.${id}`]);
  });

  it("keeps text readable in every world colour", () => {
    const ink = rgb("#12304a");
    for (const { id, colour } of firstSea().worlds) {
      // White on the answer buttons is large and bold: 3:1. Ink on the island's ground and on the trail: 4.5:1.
      expect(contrast([255, 255, 255], mix(colour, 0.78, "#000000")), `${id} buttons`).toBeGreaterThanOrEqual(3);
      expect(contrast(ink, mix(colour, 0.45, "#fff6da")), `${id} ground`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(ink, mix(colour, 0.24, "#ffffff")), `${id} trail`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("sails around: the neighbours of the ends are each other", () => {
    expect(neighbour("ns", -1)).toBe(firstSea().worlds.at(-1)!.id);
    expect(neighbour(firstSea().worlds.at(-1)!.id, 1)).toBe("ns");
  });

  it("says everything in both languages", () => {
    expect(Object.keys(seaFr).sort()).toEqual(Object.keys(seaEn).sort());
  });
});

describe("the friend of an island (097)", () => {
  const stop = (key: string, stars: AtlasCountry["stars"] = 0, skillTitle = "s"): AtlasCountry => ({ key, activityLabel: key, icon: "x", skillTitle, percentage: null, stars, path: `/${key}` });
  const atlasOf = (islands: Record<string, AtlasCountry["stars"][]>): Atlas =>
    ({ worlds: Object.entries(islands).map(([id, stars]) => ({ id, continents: [{ tier: "G2", countries: stars.map((n, i) => stop(`${id}${i}`, n)) }] })) }) as unknown as Atlas;
  const graded = (grades: Record<string, AtlasCountry["stars"]>): Atlas =>
    ({ worlds: [{ id: "ns", continents: Object.entries(grades).map(([tier, n]) => ({ tier, countries: [stop(tier, n)] })) }] }) as unknown as Atlas;
  const nobody = { boat: null, tries: {} };

  it("takes the step of the highest finished grade, lower grades counting as done", () => {
    expect(friendLook(graded({ K: 0, G2: 3, G6: 0 }), "ns")).toBe(3);
    expect(friendLook(graded({ K: 3, G2: 0 }), "ns")).toBe(1);
    // With maternelle games, the friend is only found by finishing them all.
    expect(friendLook(graded({ K: 2 }), "ns")).toBe(0);
    // Without, trying the island gives the friend of its first grade, never the grown one.
    expect(friendLook(graded({ G1: 1, G2: 0 }), "ns")).toBe(2);
    expect(friendLook(graded({ G1: 0, G2: 0 }), "ns")).toBe(0);
    // The last grade an island has gives the grown friend.
    expect(friendLook(graded({ G3: 0, G5: 3 }), "ns")).toBe(7);
    expect(stepsOf(graded({ G3: 0, G4: 0, G5: 0 }), "ns").map((s) => s.look)).toEqual([4, 5, 7]);
    expect(LOOKS.map((look) => lookAt(look - 1, false))).toEqual(LOOKS);
    expect(Object.keys(DRAWN)).toHaveLength(LOOKS.length);
  });

  it("appears grey at one star everywhere, pale at two, in colour at three", () => {
    const state = (stars: AtlasCountry["stars"][]) => friendCard(atlasOf({ ns: stars }), "ns", "G2");
    expect(state([3, 0])).toEqual({ state: "empty", left: 3 });
    expect(state([1, 3])).toEqual({ state: "seen", left: 2 });
    expect(state([2, 3])).toEqual({ state: "close", left: 1 });
    expect(state([3, 3])).toEqual({ state: "full", left: 0 });
    // The best grade counts.
    expect(friendCard(graded({ K: 2, G2: 0 }), "ns", "G2").state).toBe("close");
  });

  it("gives a keepsake for three stars on every game of a topic", () => {
    expect(keepsakes([stop("a", 3, "one"), stop("b", 3, "one"), stop("c", 2, "two")]).map((k) => [k.won, k.missing])).toEqual([
      [true, 0],
      [false, 1],
    ]);
  });

  it("hunts stars in the topic closest to complete, the best game first, and moves on from a stuck one", () => {
    const stops = [stop("a", 1, "one"), stop("b", 1, "one"), stop("c", 1, "two"), stop("d", 2, "two"), stop("e", 3, "two")];
    expect(huntStop(stops)?.key).toBe("d");
    expect(huntStop(stops, new Set(["d"]))?.key).toBe("c");
    expect(huntStop(stops, new Set(), "d")?.key).toBe("c");
    expect(huntStop([stop("a", 3)])).toBeUndefined();
  });

  it("offers the island of the boat first: new games, then its missing stars", () => {
    expect(nextStep(atlasOf({ ns: [0], pv: [1, 0] }), { boat: "pv", tries: {} }, "G2")).toMatchObject({ world: "pv", stop: { key: "pv1" } });
    expect(nextStep(atlasOf({ ns: [3, 1], pv: [0] }), nobody, "G2")).toMatchObject({ world: "ns", stop: { key: "ns1" } });
    expect(nextStep(atlasOf({ ns: [3], pv: [3] }), nobody, "G2")).toBeNull();
  });

  it("goes on along the path after a round, then back for stars, then to another island", () => {
    const after = (atlas: Atlas, key: string) => stepAfterRound(atlas, nobody, { world: "ns", tier: "G2", key });
    expect(after(atlasOf({ ns: [2, 2, 2, 0] }), "ns2")).toMatchObject({ stop: { key: "ns3" } });
    expect(after(atlasOf({ ns: [2, 3] }), "ns1")).toMatchObject({ stop: { key: "ns0" } });
    expect(after(atlasOf({ ns: [3, 3], pv: [0] }), "ns1")).toMatchObject({ world: "pv" });
  });

  it("puts the boat on the first stop never played, else the first not mastered", () => {
    expect(recommendedStop([stop("a", 1), stop("b"), stop("c")])?.key).toBe("b");
    expect(recommendedStop([stop("a", 3), stop("b", 1)])?.key).toBe("b");
    expect(recommendedStop([])).toBeUndefined();
  });
});

describe("the islands with the real activities", () => {
  let atlas: Atlas;
  beforeEach(() => {
    atlas = deriveAtlas([], allCompetencies, "en");
  });

  it("has games on the first islands from K to G5", () => {
    for (const tier of ["K", "G1", "G2", "G3", "G4", "G5"] as const) {
      for (const world of ["ns", "pv", "op"]) expect(stopsAt(atlas, world, tier).length, `${world} ${tier}`).toBeGreaterThan(0);
    }
  });
});
