import { beforeEach, describe, expect, it } from "vitest";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { ATLAS_TIERS, tierFromSegment } from "../domain/atlas/atlasContinents.js";
import { firstSea, worldBySlug } from "../domain/sea/seaWorlds.js";
import { deriveAtlas } from "./atlasModel.js";

describe("worlds and URLs (080)", () => {
  it("uses readable, unique world slugs and still resolves the old topic ids", () => {
    const slugs = firstSea().worlds.map((w) => w.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z]+(-[a-z]+)*$/);
    expect(worldBySlug(firstSea(), "fractions")?.id).toBe("fr");
    expect(worldBySlug(firstSea(), "fr")?.id).toBe("fr");
    expect(worldBySlug(firstSea(), "nope")).toBeUndefined();
  });

  it("reads grade segments in either case", () => {
    expect(tierFromSegment("g3")).toBe("G3");
    expect(tierFromSegment("k")).toBe("K");
    expect(tierFromSegment("g9")).toBeUndefined();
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

});
