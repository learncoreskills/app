import { beforeEach, describe, expect, it } from "vitest";

import { LANDMARK_IDS } from "../../components/sea/drawings/Landmark.js";
import { seaEn, seaFr } from "../../i18n/seaStrings.js";
import { deriveAtlas, type Atlas, type AtlasCountry } from "../../report/atlasModel.js";
import { allCompetencies } from "../curriculum/curriculum.js";
import { LOOKS, isNewShape } from "./growth.js";
import { hornProgress, lookEarned, nearestGrade, nextStep, pieceProgress, recommendedStop, reviewPassed, starterDue, stepAfterRound, weakestIsland } from "./questLogic.js";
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

describe("quest rules (095 QUEST-2, QUEST-3)", () => {
  const stop = (key: string, stars: AtlasCountry["stars"] = 0): AtlasCountry => ({ key, activityLabel: key, icon: "x", skillTitle: "s", percentage: null, stars, path: `/${key}` });
  const atlasOf = (islands: Record<string, AtlasCountry["stars"][]>): Atlas =>
    ({ worlds: Object.entries(islands).map(([id, stars]) => ({ id, continents: [{ tier: "G2", countries: stars.map((n, i) => stop(`${id}${i}`, n)) }] })) }) as unknown as Atlas;
  const group = firstSea().groups[0]!;
  const nobody = { friends: [] };

  it("gives a piece for two stars on three stops, or on all of them when there are fewer", () => {
    expect(pieceProgress(atlasOf({ ns: [2, 3, 1, 0] }), "ns", "G2")).toEqual({ done: 2, needed: 3, won: false });
    expect(pieceProgress(atlasOf({ ns: [2, 3, 1, 2] }), "ns", "G2").won).toBe(true);
    expect(pieceProgress(atlasOf({ ns: [2, 2] }), "ns", "G2")).toEqual({ done: 2, needed: 2, won: true });
  });

  it("leaves an island without games at the grade out of the group", () => {
    const horn = hornProgress(atlasOf({ ns: [2, 2, 2], op: [2, 2, 2], fl: [0] }), group, "G2");
    expect(horn).toEqual({ won: 2, needed: 2, ready: true, missing: undefined });
  });

  it("offers the first island that needs help, then the challenge, then the other islands", () => {
    expect(nextStep(atlasOf({ ns: [2, 2, 2], pv: [1, 0, 0], op: [0], fl: [0] }), nobody, "G2")).toMatchObject({ kind: "stop", world: "pv", stop: { key: "pv1" } });
    const ready = atlasOf({ ns: [2, 2, 2], pv: [2, 2, 2], op: [2], fl: [0], fr: [0] });
    expect(nextStep(ready, nobody, "G2")).toMatchObject({ kind: "review" });
    expect(nextStep(ready, { friends: ["zwip"] }, "G2")).toMatchObject({ kind: "stop", world: "fl" });
    expect(nextStep(atlasOf({ ns: [3], pv: [3], op: [3], fl: [3] }), { friends: ["zwip"] }, "G2")).toBeNull();
  });

  it("puts the boat on the first stop never played, else the first not mastered", () => {
    expect(recommendedStop([stop("a", 1), stop("b"), stop("c")])?.key).toBe("b");
    expect(recommendedStop([stop("a", 3), stop("b", 1)])?.key).toBe("b");
    expect(recommendedStop([])).toBeUndefined();
  });

  it("goes on along the path after a round, and follows the quest when a piece was just won", () => {
    const atlas = atlasOf({ ns: [2, 2, 2, 0], pv: [0], op: [0], fl: [0] });
    expect(stepAfterRound(atlas, nobody, { world: "ns", tier: "G2", key: "ns2" }, false)).toMatchObject({ world: "ns", stop: { key: "ns3" } });
    expect(stepAfterRound(atlas, nobody, { world: "ns", tier: "G2", key: "ns2" }, true)).toMatchObject({ world: "pv" });
  });

  it("brings the second starter for a first finished grade and the last one for another", () => {
    const grades = (g1: AtlasCountry["stars"], g2: AtlasCountry["stars"]): Atlas =>
      ({ worlds: ["ns", "fr"].map((id) => ({ id, continents: [{ tier: "G1", countries: [stop(`${id}1`, g1)] }, { tier: "G2", countries: [stop(`${id}2`, g2)] }] })) }) as unknown as Atlas;
    expect(starterDue(grades(1, 0), ["plouf"])).toBeUndefined();
    expect(starterDue(grades(2, 0), ["plouf", "zwip"])).toBe("tizon");
    expect(starterDue(grades(2, 0), ["plouf", "tizon"])).toBeUndefined();
    expect(starterDue(grades(2, 3), ["plouf", "tizon"])).toBe("mossu");
    expect(starterDue(grades(3, 3), ["plouf", "tizon", "mossu"])).toBeUndefined();
    expect(nearestGrade([grades(2, 0)])).toEqual({ done: 0, needed: 2 });
    expect(nearestGrade([grades(2, 2)])).toBeUndefined();
    expect(starterDue(atlasOf({}), ["plouf"])).toBeUndefined();
  });

  it("gives one look more per finished grade, six at most (095 QUEST-5)", () => {
    const finished = (n: number): Atlas =>
      ({ worlds: [{ id: "ns", continents: ["K", "G1", "G2", "G3", "G4", "G5", "G6"].map((tier, i) => ({ tier, countries: [stop(tier, i < n ? 2 : 1)] })) }] }) as unknown as Atlas;
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((n) => lookEarned(finished(n)))).toEqual([1, 2, 3, 4, 5, 6, 6, 6]);
    expect(LOOKS.filter(isNewShape)).toEqual([3, 5]);
  });

  it("wins a review with 6 of 8, and names the weakest island otherwise", () => {
    expect(reviewPassed(6, 8)).toBe(true);
    expect(reviewPassed(5, 8)).toBe(false);
    expect(weakestIsland({ ns: { correct: 2, total: 2 }, op: { correct: 0, total: 2 }, fl: { correct: 1, total: 2 } })).toBe("op");
  });
});

describe("the first group with the real activities", () => {
  let atlas: Atlas;
  beforeEach(() => {
    atlas = deriveAtlas([], allCompetencies, "en");
  });

  it("has games on every island of the group from K to G5", () => {
    for (const tier of ["K", "G1", "G2", "G3", "G4", "G5"] as const) {
      for (const world of ["ns", "pv", "op"]) expect(pieceProgress(atlas, world, tier).needed, `${world} ${tier}`).toBeGreaterThan(0);
    }
  });
});
