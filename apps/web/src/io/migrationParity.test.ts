import { computeCompetencyMastery } from "@learncoreskills/mastery-engine";
import { deleteChildProfile, listChildProfiles } from "@learncoreskills/profiles";
import { deleteChildProgress } from "@learncoreskills/progress-store";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { clear, getSignals } from "../storage/progressCache.js";
import fixture from "./fixtures/pre072-export.json" with { type: "json" };
import { importChild } from "./importChild.js";

/** Spec 072 T038 (quickstart row 8): a profile exported by the pre-migration (legacy activity) build,
 *  imported into the new build, yields identical mastery per competency. */
const EXPECTED: Record<string, { percentage: number; grades: [number, number, boolean][] }> = {
  "math.addition.mental": { percentage: 40, grades: [[1, 100, true], [2, 100, true]] },
  "math.subtraction.mental": { percentage: 80 / 3, grades: [[1, 200 / 3, false], [2, 200 / 3, false]] },
  "math.multiplication.mental": { percentage: 92 / 3, grades: [[1, 230 / 3, false], [2, 230 / 3, false]] },
};

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ subjects: [], generatedAt: "x" }) }) as Response),
  );
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await deleteChildProgress(fixture.profile.id);
  deleteChildProfile(window.localStorage, fixture.profile.id);
  clear(fixture.profile.id);
});

describe("pre-072 export imports with identical mastery", () => {
  it("imports and reproduces mastery per competency", async () => {
    const file = new File([JSON.stringify(fixture)], "pre072.json");
    const result = await importChild(file);
    expect(result).toEqual({ status: "imported", childId: fixture.profile.id });
    expect(listChildProfiles(window.localStorage)).toHaveLength(1);

    const signals = getSignals(fixture.profile.id);
    expect(signals).toHaveLength(fixture.recentAnswers.length);
    for (const [id, want] of Object.entries(EXPECTED)) {
      const competency = allCompetencies.find((c) => c.id === id)!;
      expect(competency).toBeDefined();
      const got = computeCompetencyMastery(signals, competency);
      expect(got.percentage).toBeCloseTo(want.percentage, 6);
      for (const [grade, pct, mastered] of want.grades) {
        const g = got.grades.find((x) => x.grade === grade)!;
        expect(g.percentage).toBeCloseTo(pct, 6);
        expect(g.mastered).toBe(mastered);
      }
    }
  });
});
