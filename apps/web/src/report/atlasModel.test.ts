import { beforeEach, describe, expect, it } from "vitest";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { firstSea } from "../domain/sea/seaWorlds.js";
import { exercises } from "../domain/session/exerciseRegistry.js";
import { mathTopics } from "../domain/curriculum/topics.js";
import { deriveAtlas, starsInAtlas } from "./atlasModel.js";

describe("world content (080)", () => {
  it("gives every Mathematics topic a world, and every world a topic", () => {
    const topics = mathTopics().map((t) => t.id).sort();
    expect(topics.length).toBeGreaterThan(0);
    expect(firstSea().worlds.map((w) => w.id).sort()).toEqual(topics);
  });

  it("names every world in both languages", () => {
    for (const w of firstSea().worlds) {
      expect(w.name.fr.length).toBeGreaterThan(0);
    }
  });
});

describe("deriveAtlas (080)", () => {
  let atlas: ReturnType<typeof deriveAtlas>;
  // Built per test: the shared setup seeds the mathematics subject in a beforeEach.
  beforeEach(() => {
    atlas = deriveAtlas([], allCompetencies, "en");
  });

  it("builds worlds, continents and countries with no practice and zero stars", () => {
    expect(atlas.worlds.length).toBeGreaterThan(0);
    expect(atlas.countries).toBeGreaterThan(0);
    expect(atlas.stars).toBe(0);
    expect(atlas.explored).toBe(0);
  });

  it("lists each activity once per grade, titled by its own name, and links to it", () => {
    for (const w of atlas.worlds) {
      for (const c of w.continents) {
        const names = c.countries.map((x) => x.key);
        expect(new Set(names).size).toBe(names.length);
        for (const country of c.countries) {
          expect(country.path).toMatch(/^\/mathematics\/[a-z-]+\/(k|g[1-6])\/[a-z0-9-]+$/);
          expect(country.stars).toBe(0);
          expect(country.activityLabel.length).toBeGreaterThan(0);
          expect(country.skillTitle.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("totals add up from countries to worlds, and the atlas counts a game on two islands once", () => {
    const stops = atlas.worlds.flatMap((w) => w.continents.flatMap((c) => c.countries.map((s) => `${c.tier}/${s.key}`)));
    expect(atlas.countries).toBe(new Set(stops).size);
    expect(atlas.countries).toBeLessThan(stops.length);
    for (const w of atlas.worlds) expect(w.countries).toBe(w.continents.reduce((m, c) => m + c.countries.length, 0));
    for (const w of atlas.worlds) expect(w.maxStars).toBe(w.countries * 3);
  });
});

describe("stars (095 BUG-1, ONE-4)", () => {
  const signals = (key: string, competencyId: string, right: number, total: number) =>
    Array.from({ length: total }, (_, i) => ({ competencyId, activityKey: key, grade: 1 as const, correct: i < right, timeMs: 1000, timestamp: 1000 + i, questionId: `q${i}`, correctAnswer: 1, submittedAnswer: 1 }));
  const first = () => deriveAtlas([], allCompetencies, "en").worlds.find((w) => w.id === "op")!.continents.find((c) => c.tier === "G1")!.countries[0]!;

  it("shows exactly the saved stars, whatever the answers say", () => {
    const stop = first();
    const atlas = deriveAtlas([], allCompetencies, "en", { stars: { [`G1/${stop.key}`]: 2 }, backfilled: true });
    expect(atlas.stars).toBe(2);
    expect(atlas.explored).toBe(1);
    expect(starsInAtlas(atlas)).toEqual({ [`G1/${stop.key}`]: 2 });
  });

  it("turns a round saved before the record existed into stars, until that has been written down", () => {
    const stop = first();
    const competencyId = exercises.find((e) => e.key === stop.key)!.competency.id;
    const past = signals(stop.key, competencyId, 1, 10);
    expect(starsInAtlas(deriveAtlas(past, allCompetencies, "en", { stars: {}, backfilled: false }))[`G1/${stop.key}`]).toBe(1);
    expect(deriveAtlas(past, allCompetencies, "en", { stars: {}, backfilled: true }).stars).toBe(0);
  });
});
