import type { Competency } from "@learncoreskills/competency-model";
import type { CompetencyMastery, GradeMastery } from "@learncoreskills/mastery-engine";
import { describe, expect, it } from "vitest";

import { deriveSkillTableRows } from "./skillTable.js";

const addition: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: [],
};

const subtraction: Competency = {
  id: "math.subtraction.mental",
  nameKey: "competency.math.subtraction.mental.name",
  descriptionKey: "competency.math.subtraction.mental.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: ["math.addition.mental"],
};

function gradeMastery(grade: number, percentage: number | "not-started"): GradeMastery {
  return {
    competencyId: "irrelevant-for-these-fixtures",
    grade,
    percentage,
    attemptsConsidered: percentage === "not-started" ? 0 : 10,
    mastered: percentage !== "not-started" && percentage >= 90,
  };
}

function competencyMastery(
  competencyId: string,
  grades: GradeMastery[],
): CompetencyMastery {
  const numeric = grades.map((g) => (g.percentage === "not-started" ? 0 : g.percentage));
  return {
    competencyId,
    percentage: numeric.reduce((a, b) => a + b, 0) / numeric.length,
    grades,
  };
}

describe("deriveSkillTableRows", () => {
  it("shows only the attempted grade tier's percentage, blank elsewhere", () => {
    const mastery = [
      competencyMastery(addition.id, [
        gradeMastery(1, 82),
        gradeMastery(2, "not-started"),
        gradeMastery(3, "not-started"),
        gradeMastery(4, "not-started"),
        gradeMastery(5, "not-started"),
      ]),
    ];

    const rows = deriveSkillTableRows([addition], mastery);

    expect(rows).toHaveLength(1);
    expect(rows[0]!.competencyId).toBe(addition.id);
    expect(rows[0]!.subjectLabel).toBe("Mathematics");
    expect(rows[0]!.grades).toEqual([
      { grade: 1, percentage: 82 },
      { grade: 2, percentage: null },
      { grade: 3, percentage: null },
      { grade: 4, percentage: null },
      { grade: 5, percentage: null },
    ]);
  });

  it("omits a competency with every grade tier not-started", () => {
    const mastery = [
      competencyMastery(addition.id, [
        gradeMastery(1, "not-started"),
        gradeMastery(2, "not-started"),
        gradeMastery(3, "not-started"),
        gradeMastery(4, "not-started"),
        gradeMastery(5, "not-started"),
      ]),
    ];

    const rows = deriveSkillTableRows([addition], mastery);

    expect(rows).toHaveLength(0);
  });

  it("produces one independent row per attempted competency, in competencies order", () => {
    const mastery = [
      competencyMastery(subtraction.id, [gradeMastery(1, 61), gradeMastery(2, "not-started")]),
      competencyMastery(addition.id, [gradeMastery(1, 82), gradeMastery(2, "not-started")]),
    ];

    const rows = deriveSkillTableRows([addition, subtraction], mastery);

    expect(rows.map((r) => r.competencyId)).toEqual([addition.id, subtraction.id]);
    expect(rows[0]!.grades[0]!.percentage).toBe(82);
    expect(rows[1]!.grades[0]!.percentage).toBe(61);
  });

  it("returns an empty array when nothing has been attempted", () => {
    const mastery = [
      competencyMastery(addition.id, [gradeMastery(1, "not-started")]),
      competencyMastery(subtraction.id, [gradeMastery(1, "not-started")]),
    ];

    expect(deriveSkillTableRows([addition, subtraction], mastery)).toEqual([]);
  });
});
