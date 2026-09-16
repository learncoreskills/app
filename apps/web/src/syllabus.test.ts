import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import { buildSyllabusGrade } from "./syllabus.js";

function competency(overrides: Partial<Competency> = {}): Competency {
  return {
    id: "c",
    nameKey: "competency.c.name",
    descriptionKey: "competency.c.description",
    subjectId: "mathematics",
    targetGrade: 1,
    gradeCount: 5,
    prerequisiteIds: [],
    scoreInputs: [{ kind: "activity", id: "c" }],
    ...overrides,
  };
}

function signalsFor(competencyId: string, grade: number, count: number, correctCount: number): MasterySignal[] {
  return Array.from({ length: count }, (_, i) => ({
    competencyId,
    grade,
    correct: i < correctCount,
    timeMs: 1000,
    timestamp: i,
    questionId: `${competencyId}-${grade}-${i}`,
  }));
}

describe("buildSyllabusGrade", () => {
  it("returns one SyllabusEntry per competency matching targetGrade, in allCompetencies order", () => {
    const a = competency({ id: "a", targetGrade: 1 });
    const b = competency({ id: "b", targetGrade: 1 });
    const c = competency({ id: "c", targetGrade: 2 });

    const result = buildSyllabusGrade([], [a, b, c], 1);

    expect(result.grade).toBe(1);
    expect(result.entries.map((e) => e.competency.id)).toEqual(["a", "b"]);
  });

  it("labels a never-practiced competency as not-yet (AS-2, SC-003)", () => {
    const a = competency({ id: "a", targetGrade: 1 });
    const result = buildSyllabusGrade([], [a], 1);
    expect(result.entries[0]?.passStatus).toBe("not-yet");
  });

  it("labels a competency 'passed' when computeGradeMastery's new rule reports mastered:true (AS-3)", () => {
    const a = competency({ id: "a", targetGrade: 1 });
    const signals = signalsFor("a", 1, 20, 18); // 90% >= 80%, fast pass at 20 attempts
    const result = buildSyllabusGrade(signals, [a], 1);
    expect(result.entries[0]?.passStatus).toBe("passed");
  });

  it("returns an empty entries array for a grade with zero matching competencies, no error", () => {
    const a = competency({ id: "a", targetGrade: 1 });
    const result = buildSyllabusGrade([], [a], 3);
    expect(result.entries).toEqual([]);
  });

  it("resolves to not-yet, never an error, for a competency with no scoreInputs configured", () => {
    const { scoreInputs, ...withoutScoreInputs } = competency({ id: "a", targetGrade: 1 });
    void scoreInputs;
    const a: Competency = withoutScoreInputs;
    expect(() => buildSyllabusGrade([], [a], 1)).not.toThrow();
    const result = buildSyllabusGrade([], [a], 1);
    expect(result.entries[0]?.passStatus).toBe("not-yet");
  });
});
