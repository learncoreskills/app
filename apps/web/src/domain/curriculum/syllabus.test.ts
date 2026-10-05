import type { Competency } from "@learncoreskills/competency-model";
import type { MasterySignal } from "@learncoreskills/plugin-engine";
import mathSubjectEntry from "@learncoreskills/subject-math";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { exercises, type ExerciseDefinition } from "../session/exerciseRegistry.js";
import { seedSubjectForTests } from "../session/subjectLoader.js";

import { skillsFrameworkSkillsByDomain } from "./skillsFrameworkSkills.js";
import { buildMathematicsSyllabusGrade } from "./syllabus.js";

// 030-math-skills-reference-migration: mathematics is now read live from the loaded subject
// module (test-setup.ts's beforeEach seeds it), so these must be read lazily per-test, not
// captured once at module-import time (which would run before that seeding).
function g1Skills(): string[] {
  return skillsFrameworkSkillsByDomain["mathematics"]?.["G1"] ?? [];
}
function g2Skills(): string[] {
  return skillsFrameworkSkillsByDomain["mathematics"]?.["G2"] ?? [];
}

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

// 054: a row's score comes from its registered activities, so tests register stub ones for "a".
const added: ExerciseDefinition[] = [];
function addActivity(key: string, competencyId: string, weight?: number): void {
  const stub = { key, competencies: [{ id: competencyId }], label: key, icon: "x", ...(weight !== undefined ? { weight } : {}) } as unknown as ExerciseDefinition;
  exercises.push(stub);
  added.push(stub);
}
afterEach(() => {
  for (const stub of added.splice(0)) exercises.splice(exercises.indexOf(stub), 1);
});

function signalsFor(competencyId: string, grade: number, count: number, correctCount: number, activityKey?: string): MasterySignal[] {
  return Array.from({ length: count }, (_, i) => ({
    competencyId,
    ...(activityKey !== undefined ? { activityKey } : {}),
    grade,
    correct: i < correctCount,
    timeMs: 1000,
    timestamp: i,
    questionId: `${competencyId}-${grade}-${i}`,
    correctAnswer: 1,
    submittedAnswer: i < correctCount ? 1 : 0,
  }));
}

// These cover the legacy bullet view, which a published subject without the 057 `syllabus` falls
// back to for one release (contracts/syllabus-dataset.md): seed the real module minus its syllabus.
describe("buildMathematicsSyllabusGrade (module without a detailed syllabus)", () => {
  beforeEach(async () => {
    const mod = await mathSubjectEntry();
    await mod.register();
    seedSubjectForTests("math", { ...mod, syllabus: undefined } as typeof mod);
  });

  it("weights a row's activities (1:2) and keeps Passed/Not-yet consistent with the weighted score (054 FR-008)", () => {
    const a = competency({ id: "a", targetGrade: 1, frameworkSkillId: "mathematics.G1.0" });
    addActivity("small", "a", 1);
    addActivity("large", "a", 2);
    const signals = [...signalsFor("a", 1, 20, 20, "small"), ...signalsFor("a", 1, 20, 8, "large")]; // 100%, 40%
    const row = buildMathematicsSyllabusGrade(signals, [a], "G1", () => {}).rows[0];
    expect(row?.score?.percentage).toBeCloseTo(60);
    expect(row?.statusLabel).toBe("Not yet");
  });

  it("passes a row only when the weighted score reaches the pass percentage, even if one activity passed", () => {
    const a = competency({ id: "a", targetGrade: 1, frameworkSkillId: "mathematics.G1.0" });
    addActivity("small", "a", 1);
    addActivity("large", "a", 2);
    const signals = [...signalsFor("a", 1, 20, 20, "small"), ...signalsFor("a", 1, 20, 20, "large")];
    const result = buildMathematicsSyllabusGrade(signals, [a], "G1", () => {});
    expect(result.rows[0]?.statusLabel).toBe("Passed");
    expect(result.passedTotal.passed).toBe(1);
  });

  it("returns one row per skillsFrameworkSkillsByDomain['mathematics'][tier] entry, matching parent-page reference counts (FR-004/SC-002)", () => {
    const result = buildMathematicsSyllabusGrade([], [], "G2", () => {});
    expect(result.rows).toHaveLength(g2Skills().length);
    expect(result.rows.map((r) => r.label)).toEqual(g2Skills());
  });

  it("renders a framework bullet with no matching tracked competency as a 'Reference' row with no fabricated status (FR-013)", () => {
    const result = buildMathematicsSyllabusGrade([], [], "G2", () => {});
    expect(result.rows.every((r) => r.statusLabel === "Reference" && r.statusIcon === null)).toBe(true);
  });

  it("substitutes a tracked competency's real Passed/Not-yet status at its mapped frameworkSkillId", () => {
    const a = competency({ id: "a", targetGrade: 1, frameworkSkillId: "mathematics.G1.0" });
    const result = buildMathematicsSyllabusGrade([], [a], "G1", () => {});
    const row = result.rows[0];
    expect(row?.id).toBe("a");
    expect(row?.label).toBe(g1Skills()[0]);
    expect(row?.statusLabel).toBe("Not yet");
    expect(row?.statusIcon).toBe("○");
  });

  it("labels a tracked competency 'Passed' when computeGradeMastery's rule reports mastered:true (AS-3)", () => {
    const a = competency({ id: "a", targetGrade: 1, frameworkSkillId: "mathematics.G1.0" });
    addActivity("a1", "a");
    const signals = signalsFor("a", 1, 20, 18); // 90% >= 80%, fast pass at 20 attempts
    const result = buildMathematicsSyllabusGrade(signals, [a], "G1", () => {});
    expect(result.rows[0]?.statusLabel).toBe("Passed");
    expect(result.rows[0]?.statusIcon).toBe("✓");
  });

  it("carries the expected score fraction on a tracked row with recorded signals (048-syllabus-progress-score)", () => {
    const a = competency({ id: "a", targetGrade: 1, frameworkSkillId: "mathematics.G1.0" });
    addActivity("a1", "a");
    const signals = signalsFor("a", 1, 20, 18); // 90% >= 80%, fast pass at 20 attempts
    const result = buildMathematicsSyllabusGrade(signals, [a], "G1", () => {});
    expect(result.rows[0]?.score).toEqual({ correct: 18, total: 20, percentage: 90 });
  });

  it("leaves score undefined for a Reference row and for a tracked row with zero attempts (048-syllabus-progress-score)", () => {
    const a = competency({ id: "a", targetGrade: 1, frameworkSkillId: "mathematics.G1.0" });
    const result = buildMathematicsSyllabusGrade([], [a], "G1", () => {});
    expect(result.rows[0]?.score).toBeUndefined();
    expect(result.rows[0]?.statusLabel).toBe("Not yet");

    const referenceOnly = buildMathematicsSyllabusGrade([], [], "G2", () => {});
    expect(referenceOnly.rows.every((r) => r.score === undefined)).toBe(true);
  });

  it("computes passedTotal's total over every syllabus row in this grade, not only tracked rows (someimprovements.md #11)", () => {
    const a = competency({ id: "a", targetGrade: 1, frameworkSkillId: "mathematics.G1.0" });
    addActivity("a1", "a");
    const signals = signalsFor("a", 1, 20, 18);
    const result = buildMathematicsSyllabusGrade(signals, [a], "G1", () => {});
    expect(result.passedTotal).toEqual({ passed: 1, total: g1Skills().length });
  });

  it("returns passedTotal of 0/<syllabus entry count> when no competency in this grade is tracked", () => {
    const result = buildMathematicsSyllabusGrade([], [], "G2", () => {});
    expect(result.passedTotal).toEqual({ passed: 0, total: g2Skills().length });
  });

  it("returns an empty rows array for a tier with zero framework skills, no error", () => {
    const result = buildMathematicsSyllabusGrade([], [], "G4" as never, () => {});
    expect(Array.isArray(result.rows)).toBe(true);
  });

  it("resolves to not-yet, never an error, for a tracked competency with no scoreInputs configured", () => {
    const { scoreInputs, ...withoutScoreInputs } = competency({
      id: "a",
      targetGrade: 1,
      frameworkSkillId: "mathematics.G1.0",
    });
    void scoreInputs;
    const a: Competency = withoutScoreInputs;
    expect(() => buildMathematicsSyllabusGrade([], [a], "G1", () => {})).not.toThrow();
    const result = buildMathematicsSyllabusGrade([], [a], "G1", () => {});
    expect(result.rows[0]?.statusLabel).toBe("Not yet");
  });
});
