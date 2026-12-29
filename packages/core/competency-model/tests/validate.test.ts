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
    targetGrade: 1,
    gradeCount: 5,
    prerequisiteIds: [],
    ...overrides,
  };
}

describe("validateCompetencyModel — identity, grade, and target grade bounds", () => {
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

  it("accepts a 1-grade competency (spec edge case: not every competency has 5 grades)", () => {
    const result = validateCompetencyModel(
      [mathematics],
      [competency({ id: "math.counting", gradeCount: 1 })],
    );
    expect(result.valid).toBe(true);
  });

  it("rejects a non-positive or non-integer gradeCount", () => {
    const zero = validateCompetencyModel([mathematics], [competency({ gradeCount: 0 })]);
    expect(zero.errors).toContainEqual({
      kind: "invalid-grade-count",
      competencyId: "math.addition.mental",
      gradeCount: 0,
    });

    const fractional = validateCompetencyModel(
      [mathematics],
      [competency({ gradeCount: 2.5 })],
    );
    expect(fractional.errors).toContainEqual({
      kind: "invalid-grade-count",
      competencyId: "math.addition.mental",
      gradeCount: 2.5,
    });
  });

  it("rejects a targetGrade outside K, P and 1..6", () => {
    for (const bad of [7, 0, 2.5, "G1"]) {
      const result = validateCompetencyModel(
        [mathematics],
        [competency({ targetGrade: bad as Competency["targetGrade"] })],
      );
      expect(result.errors).toContainEqual({
        kind: "invalid-target-grade",
        competencyId: "math.addition.mental",
        targetGrade: bad,
      });
    }
  });

  it('accepts targetGrade "K" and 6 (057-detailed-syllabus-migration: K–G6 levels)', () => {
    for (const targetGrade of ["K", 6] as Competency["targetGrade"][]) {
      const result = validateCompetencyModel([mathematics], [competency({ targetGrade })]);
      expect(result.errors).toEqual([]);
    }
  });

  it('accepts targetGrade "P" (017-baseline-mastery-tracking: pre-school baseline tier)', () => {
    const result = validateCompetencyModel(
      [mathematics],
      [competency({ id: "math.geometry.baseline-shapes", targetGrade: "P", gradeCount: 1 })],
    );
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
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
      targetGrade: 2,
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

describe("validateCompetencyModel — scoreInputs (024-syllabus-competency-score FR-006/FR-007)", () => {
  it("rejects a scoreInputs weight that is not > 0", () => {
    const result = validateCompetencyModel(
      [mathematics],
      [competency({ scoreInputs: [{ kind: "activity", id: "addition", weight: 0 }] })],
      ["addition"],
    );
    expect(result.errors).toContainEqual({
      kind: "invalid-score-input-weight",
      competencyId: "math.addition.mental",
      inputId: "addition",
      weight: 0,
    });
  });

  it("rejects a kind:'competency' scoreInput referencing a nonexistent competency id", () => {
    const result = validateCompetencyModel(
      [mathematics],
      [competency({ scoreInputs: [{ kind: "competency", id: "does.not.exist" }] })],
    );
    expect(result.errors).toContainEqual({
      kind: "unknown-score-input-competency",
      competencyId: "math.addition.mental",
      inputId: "does.not.exist",
    });
  });

  it("rejects a kind:'activity' scoreInput referencing a key absent from knownActivityKeys", () => {
    const result = validateCompetencyModel(
      [mathematics],
      [competency({ scoreInputs: [{ kind: "activity", id: "unknown-activity" }] })],
      ["addition", "subtraction"],
    );
    expect(result.errors).toContainEqual({
      kind: "unknown-score-input-activity",
      competencyId: "math.addition.mental",
      inputId: "unknown-activity",
    });
  });

  it("accepts a valid scoreInputs config (both kinds, valid ids, positive weights)", () => {
    const prerequisite = competency({ id: "math.addition.baseline-concrete" });
    const main = competency({
      scoreInputs: [
        { kind: "activity", id: "addition", weight: 2 },
        { kind: "competency", id: "math.addition.baseline-concrete", weight: 1 },
      ],
    });
    const result = validateCompetencyModel([mathematics], [prerequisite, main], ["addition"]);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
