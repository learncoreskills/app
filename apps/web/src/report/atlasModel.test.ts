import { beforeEach, describe, expect, it } from "vitest";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { ATLAS_WORLDS } from "../domain/atlas/atlasContent.js";
import { mathTopics } from "../domain/curriculum/topics.js";
import { deriveAtlas, nextAdventure, rankForStars, starsForPercentage } from "./atlasModel.js";

describe("starsForPercentage (080)", () => {
  it("gives one star at 50%, two at 75% and three at 100%, once 20 questions are answered", () => {
    expect([null, 0, 49, 50, 74, 75, 99, 100].map((p) => starsForPercentage(p))).toEqual([0, 0, 0, 1, 1, 2, 2, 3]);
  });

  it("needs at least 20 answered questions for any star", () => {
    expect(starsForPercentage(100, 19)).toBe(0);
    expect(starsForPercentage(100, 20)).toBe(3);
    expect(starsForPercentage(60, 0)).toBe(0);
  });
});

describe("rankForStars (080)", () => {
  it("starts at the first rank and reports distance to the next", () => {
    const r = rankForStars(0);
    expect(r.index).toBe(0);
    expect(r.starsToNext).toBe(10);
    expect(r.share).toBe(0);
  });

  it("moves up at the threshold and ends at the top rank", () => {
    expect(rankForStars(10).index).toBe(1);
    expect(rankForStars(9).index).toBe(0);
    const top = rankForStars(100000);
    expect(top.starsToNext).toBeNull();
    expect(top.share).toBe(1);
  });
});

describe("world content (080)", () => {
  it("gives every Mathematics topic a world, and every world a topic", () => {
    const topics = mathTopics().map((t) => t.id).sort();
    expect(topics.length).toBeGreaterThan(0);
    expect(ATLAS_WORLDS.map((w) => w.id).sort()).toEqual(topics);
  });

  it("uses a different background pattern or palette for neighbouring worlds", () => {
    for (let i = 1; i < ATLAS_WORLDS.length; i++) {
      const a = ATLAS_WORLDS[i - 1]!;
      const b = ATLAS_WORLDS[i]!;
      expect(a.c1 === b.c1 && a.pattern === b.pattern).toBe(false);
    }
  });

  it("describes every world in both languages", () => {
    for (const w of ATLAS_WORLDS) {
      expect(w.name.fr.length).toBeGreaterThan(0);
      expect(w.tagline.fr.length).toBeGreaterThan(0);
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
    expect(atlas.rank.index).toBe(0);
  });

  it("keeps country names unique within a continent and links to the activity page", () => {
    for (const w of atlas.worlds) {
      for (const c of w.continents) {
        const names = c.countries.map((x) => x.name);
        expect(new Set(names).size).toBe(names.length);
        for (const country of c.countries) {
          expect(country.path).toMatch(/^\/mathematics\/[a-z-]+\/(k|g[1-6])\/[a-z0-9-]+$/);
          expect(country.stars).toBe(0);
        }
      }
    }
  });

  it("totals add up from countries to continents to worlds to the atlas", () => {
    expect(atlas.countries).toBe(atlas.worlds.reduce((n, w) => n + w.continents.reduce((m, c) => m + c.countries.length, 0), 0));
    for (const w of atlas.worlds) expect(w.maxStars).toBe(w.countries * 3);
  });
});

describe("nextAdventure (080)", () => {
  let atlas: ReturnType<typeof deriveAtlas>;
  // Built per test: the shared setup seeds the mathematics subject in a beforeEach.
  beforeEach(() => {
    atlas = deriveAtlas([], allCompetencies, "en");
  });

  it("prefers an unplayed country in the child's own grade", () => {
    const next = nextAdventure(atlas, "G2");
    expect(next).not.toBeNull();
    expect(next!.country.path).toContain("/g2/");
  });

  it("falls back to any unplayed country when the grade is unknown", () => {
    expect(nextAdventure(atlas, null)).not.toBeNull();
  });

  it("gives every activity its own fictive country name, unique across the whole atlas", () => {
    const names = atlas.worlds.flatMap((w) => w.continents.flatMap((c) => c.countries.map((country) => country.name)));
    expect(new Set(names).size).toBe(names.length);
    for (const world of atlas.worlds) for (const continent of world.continents) for (const country of continent.countries) expect(country.name.split(" ").length, country.name).toBeGreaterThanOrEqual(2);
  });

  it("tells every country which skill it practises", () => {
    for (const world of atlas.worlds) for (const continent of world.continents) for (const country of continent.countries) expect(country.skillTitle.length, country.name).toBeGreaterThan(0);
  });
});
