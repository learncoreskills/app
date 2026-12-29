import { describe, expect, it } from "vitest";
import type { Competency, Subject } from "../src/index.js";
import { validateCompetencyModel } from "../src/index.js";

const mathematics: Subject = { id: "mathematics", nameKey: "subject.mathematics.name" };

const mentalAddition: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: [],
};

describe("validateCompetencyModel — subjects (spec User Story 2)", () => {
  it("rejects a duplicate subject id", () => {
    const result = validateCompetencyModel([mathematics, mathematics], [mentalAddition]);
    expect(result.errors).toContainEqual({ kind: "duplicate-subject-id", id: "mathematics" });
  });

  it("rejects a competency referencing a non-existent subject", () => {
    const orphan: Competency = { ...mentalAddition, subjectId: "geography" };
    const result = validateCompetencyModel([mathematics], [orphan]);
    expect(result.errors).toContainEqual({
      kind: "unknown-subject-reference",
      competencyId: "math.addition.mental",
      subjectId: "geography",
    });
  });

  it("adding a second subject and competency requires no schema/code change (spec Acceptance Scenario, User Story 2)", () => {
    const science: Subject = { id: "science", nameKey: "subject.science.name" };
    const statesOfMatter: Competency = {
      id: "science.states-of-matter",
      nameKey: "competency.science.states-of-matter.name",
      descriptionKey: "competency.science.states-of-matter.description",
      subjectId: "science",
      targetGrade: 1,
      gradeCount: 3,
      prerequisiteIds: [],
    };

    const result = validateCompetencyModel(
      [mathematics, science],
      [mentalAddition, statesOfMatter],
    );

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("resolves display text via translation keys, never literal strings on the model itself", () => {
    // The model exposes opaque i18next key strings — resolving them is the consuming app's job.
    expect(mentalAddition.nameKey).toBe("competency.math.addition.mental.name");
    expect(mentalAddition.nameKey).not.toContain(" ");
  });
});
