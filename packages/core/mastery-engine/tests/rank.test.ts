import { describe, expect, it } from "vitest";

import { rankWeakestCompetencies } from "../src/rank.js";
import type { CompetencyMastery } from "../src/types.js";

function mastery(competencyId: string, percentage: number): CompetencyMastery {
  return { competencyId, percentage, grades: [] };
}

describe("rankWeakestCompetencies", () => {
  it("orders competencies ascending by percentage, weakest first", () => {
    const input = [mastery("a", 80), mastery("b", 20), mastery("c", 50)];
    const ranked = rankWeakestCompetencies(input);
    expect(ranked.map((m) => m.competencyId)).toEqual(["b", "c", "a"]);
  });

  it("does not mutate the input array", () => {
    const input = [mastery("a", 80), mastery("b", 20)];
    const original = [...input];
    rankWeakestCompetencies(input);
    expect(input).toEqual(original);
  });

  it("returns an empty array for empty input", () => {
    expect(rankWeakestCompetencies([])).toEqual([]);
  });
});
