import { describe, expect, it } from "vitest";
import type { Competency, Subject } from "../src/types.js";
import {
  detectPrerequisiteCycles,
  findCompetency,
  validateCompetencyModel,
} from "../src/validate.js";

const mathematics: Subject = { id: "mathematics", nameKey: "subject.mathematics.name" };

function competency(overrides: Partial<Competency> = {}): Competency {
  return {
    id: "math.addition.mental",
    nameKey: "competency.math.addition.mental.name",
    descriptionKey: "competency.math.addition.mental.description",
    subjectId: "mathematics",
    level: 1,
    tierCount: 5,
    prerequisiteIds: [],
    ...overrides,
  };
}

describe("validateCompetencyModel — identity, tier, and level bounds", () => {
  it("accepts a well-formed competency (spec Acceptance Scenario 1)", () => {
    const result = validateCompetencyModel([mathematics], [competency()]);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("rejects a duplicate competency id", () => {
    const result = validateCompetencyModel(
      [mathematics],
      [competency(), competency()],
    );
    expect(result.valid).toBe(false);
    expect(result.errors).toContainEqual({
      kind: "duplicate-competency-id",
      id: "math.addition.mental",
    });
  });

  it("accepts a 1-tier competency (spec edge case: not every competency has 5 tiers)", () => {
    const result = validateCompetencyModel(
      [mathematics],
      [competency({ id: "math.counting", tierCount: 1 })],
    );
    expect(result.valid).toBe(true);
  });

  it("rejects a non-positive or non-integer tierCount", () => {
    const zero = validateCompetencyModel([mathematics], [competency({ tierCount: 0 })]);
    expect(zero.errors).toContainEqual({
      kind: "invalid-tier-count",
      competencyId: "math.addition.mental",
      tierCount: 0,
    });

    const fractional = validateCompetencyModel(
      [mathematics],
      [competency({ tierCount: 2.5 })],
    );
    expect(fractional.errors).toContainEqual({
      kind: "invalid-tier-count",
      competencyId: "math.addition.mental",
      tierCount: 2.5,
    });
  });

  it("rejects a level outside 1..5", () => {
    const result = validateCompetencyModel(
      [mathematics],
      [competency({ level: 6 as Competency["level"] })],
    );
    expect(result.errors).toContainEqual({
      kind: "invalid-level",
      competencyId: "math.addition.mental",
      level: 6,
    });
  });
});

describe("validateCompetencyModel — prerequisites (spec Acceptance Scenario 2, edge cases)", () => {
  it("accepts zero prerequisites with no placeholder required (spec edge case)", () => {
    const result = validateCompetencyModel(
      [mathematics],
      [competency({ prerequisiteIds: [] })],
    );
    expect(result.valid).toBe(true);
  });

  it("accepts declared prerequisites as a readable hint (spec Acceptance Scenario 2)", () => {
    const base = competency();
    const advanced = competency({
      id: "math.addition.mental.advanced",
      level: 2,
      prerequisiteIds: [base.id],
    });
    const result = validateCompetencyModel([mathematics], [base, advanced]);
    expect(result.valid).toBe(true);
    // No exported function filters/blocks on prerequisiteIds — it is data only.
    expect(findCompetency([base, advanced], advanced.id)?.prerequisiteIds).toEqual([base.id]);
  });

  it("rejects a prerequisite id that references a non-existent competency", () => {
    const result = validateCompetencyModel(
      [mathematics],
      [competency({ prerequisiteIds: ["does.not.exist"] })],
    );
    expect(result.errors).toContainEqual({
      kind: "unknown-prerequisite-reference",
      competencyId: "math.addition.mental",
      prerequisiteId: "does.not.exist",
    });
  });

  it("rejects a direct circular prerequisite (spec edge case)", () => {
    const a = competency({ id: "a", prerequisiteIds: ["b"] });
    const b = competency({ id: "b", prerequisiteIds: ["a"] });
    const result = validateCompetencyModel([mathematics], [a, b]);
    expect(result.valid).toBe(false);
    const cycleError = result.errors.find((e) => e.kind === "prerequisite-cycle");
    expect(cycleError && cycleError.kind === "prerequisite-cycle" && cycleError.competencyIds.sort()).toEqual([
      "a",
      "b",
    ]);
  });

  it("rejects a transitive circular prerequisite (a -> b -> c -> a)", () => {
    const a = competency({ id: "a", prerequisiteIds: ["b"] });
    const b = competency({ id: "b", prerequisiteIds: ["c"] });
    const c = competency({ id: "c", prerequisiteIds: ["a"] });
    const cyclic = detectPrerequisiteCycles([a, b, c]);
    expect(cyclic.sort()).toEqual(["a", "b", "c"]);
  });

  it("detects no cycle in an acyclic multi-parent graph (competencies form a graph, not just a tree)", () => {
    const root = competency({ id: "root" });
    const left = competency({ id: "left", prerequisiteIds: ["root"] });
    const right = competency({ id: "right", prerequisiteIds: ["root"] });
    const merge = competency({ id: "merge", prerequisiteIds: ["left", "right"] });
    expect(detectPrerequisiteCycles([root, left, right, merge])).toEqual([]);
  });
});

describe("findCompetency", () => {
  it("returns undefined instead of throwing for a missing id", () => {
    expect(findCompetency([competency()], "missing")).toBeUndefined();
  });
});
