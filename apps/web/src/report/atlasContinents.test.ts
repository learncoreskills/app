import { beforeEach, describe, expect, it } from "vitest";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { ATLAS_WORLDS, atlasWorldBySlug } from "../domain/atlas/atlasContent.js";
import { ATLAS_TIERS, WORLD_CONTINENTS, continentOf, tierFromSegment } from "../domain/atlas/atlasContinents.js";
import { deriveAtlas } from "./atlasModel.js";

describe("themed continents and URLs (080)", () => {
  it("gives every world seven continents of its own, with names unique across the whole atlas", () => {
    const all: string[] = [];
    for (const w of ATLAS_WORLDS) {
      const list = WORLD_CONTINENTS[w.id]!;
      expect(list).toHaveLength(ATLAS_TIERS.length);
      for (const c of list) {
        expect(c.name.fr.length).toBeGreaterThan(0);
        all.push(c.name.en);
      }
    }
    expect(new Set(all).size).toBe(all.length);
  });

  it("looks a continent up by world and grade", () => {
    expect(continentOf("fr", "K").name.en).toBe("Crumb Meadow");
    expect(continentOf("fr", "G1").name.en).toBe("Slice Shore");
    expect(continentOf("tim", "G1").name.en).toBe("O'Clock Orchard");
  });

  it("uses readable, unique world slugs and still resolves the old topic ids", () => {
    const slugs = ATLAS_WORLDS.map((w) => w.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z]+(-[a-z]+)*$/);
    expect(atlasWorldBySlug("fractions")?.id).toBe("fr");
    expect(atlasWorldBySlug("fr")?.id).toBe("fr");
    expect(atlasWorldBySlug("nope")).toBeUndefined();
  });

  it("reads grade segments in either case", () => {
    expect(tierFromSegment("g3")).toBe("G3");
    expect(tierFromSegment("k")).toBe("K");
    expect(tierFromSegment("g9")).toBeUndefined();
  });

  it("does not paint Fractopia pink", () => {
    const fractions = ATLAS_WORLDS.find((w) => w.id === "fr")!;
    expect(fractions.c1.toLowerCase()).not.toBe("#e0409a");
  });
});

describe("continents of the atlas (080)", () => {
  let atlas: ReturnType<typeof deriveAtlas>;
  // Built per test: the shared setup seeds the mathematics subject in a beforeEach.
  beforeEach(() => {
    atlas = deriveAtlas([], allCompetencies, "en");
  });

  it("lists continents from K up to G6, never K last", () => {
    for (const w of atlas.worlds) {
      const order = w.continents.map((c) => ATLAS_TIERS.indexOf(c.tier as (typeof ATLAS_TIERS)[number]));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
    const fractions = atlas.worlds.find((w) => w.id === "fr")!;
    expect(fractions.continents[0]!.tier).toBe("K");
  });

  it("spells out what each continent really covers", () => {
    const fractions = atlas.worlds.find((w) => w.id === "fr")!;
    for (const c of fractions.continents) {
      expect(c.subjects.length).toBeGreaterThan(0);
      expect(c.subjects.length).toBeLessThanOrEqual(3);
    }
  });
});
