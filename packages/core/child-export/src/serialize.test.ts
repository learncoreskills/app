import { recordAnswer } from "@learncoreskills/progress-store";
import { describe, expect, it } from "vitest";

import { serializeChildExport } from "./serialize.js";
import { CURRENT_SCHEMA_VERSION, type ChildExportProfile } from "./types.js";

function baseAnswerInput(overrides: Partial<Parameters<typeof recordAnswer>[0]> = {}) {
  return {
    childId: "child-1",
    subjectId: "number-sense",
    competencyId: "math.addition.mental",
    grade: 1,
    questionId: "q1",
    correctAnswer: 7,
    submittedAnswer: 7,
    correct: true,
    timestamp: 2000,
    ...overrides,
  };
}

describe("serializeChildExport", () => {
  it("always writes the current schema version", async () => {
    const profile: ChildExportProfile = { id: "child-schema", alias: "Alex", createdAt: 1000, currentGrade: 3 };
    const result = await serializeChildExport(profile);
    expect(result.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
  });

  it("copies the profile fields verbatim", async () => {
    const profile: ChildExportProfile = { id: "child-profile", alias: "Alex", createdAt: 1000, currentGrade: 3 };
    const result = await serializeChildExport(profile);
    expect(result.profile).toEqual({ id: "child-profile", alias: "Alex", createdAt: 1000, currentGrade: 3 });
  });

  it("writes birthYear when the profile has one, and omits it otherwise", async () => {
    const withYear = await serializeChildExport({ id: "child-by", alias: "Alex", createdAt: 1, birthYear: 2019 });
    expect(withYear.profile.birthYear).toBe(2019);
    const without = await serializeChildExport({ id: "child-nby", alias: "Alex", createdAt: 1 });
    expect("birthYear" in without.profile).toBe(false);
  });

  it("normalizes a missing currentGrade to null", async () => {
    const profileWithoutGrade: ChildExportProfile = { id: "child-no-grade", alias: "Sam", createdAt: 2000 };
    const result = await serializeChildExport(profileWithoutGrade);
    expect(result.profile.currentGrade).toBeNull();
  });

  it("succeeds for a child with no recorded history yet", async () => {
    const profile: ChildExportProfile = { id: "child-empty", alias: "Sam", createdAt: 2000, currentGrade: null };
    const result = await serializeChildExport(profile);
    expect(result.recentAnswers).toEqual([]);
    expect(result.monthlyScores).toEqual([]);
  });

  it("stamps exportedAt with the current time", async () => {
    const profile: ChildExportProfile = { id: "child-timestamp", alias: "Alex", createdAt: 1000, currentGrade: 3 };
    const before = Date.now();
    const result = await serializeChildExport(profile);
    const after = Date.now();
    expect(result.exportedAt).toBeGreaterThanOrEqual(before);
    expect(result.exportedAt).toBeLessThanOrEqual(after);
  });

  it("includes recent answers and monthly scores across every subject the child has history in", async () => {
    const childId = "child-multi-subject";
    await recordAnswer(baseAnswerInput({ childId, subjectId: "number-sense", questionId: "q1", timestamp: 1000 }));
    await recordAnswer(
      baseAnswerInput({ childId, subjectId: "shapes-space", questionId: "q2", timestamp: 2000, correct: false }),
    );

    const profile: ChildExportProfile = { id: childId, alias: "Robin", createdAt: 500, currentGrade: 2 };
    const result = await serializeChildExport(profile);

    expect(result.recentAnswers).toHaveLength(2);
    expect(result.recentAnswers.map((entry) => entry.subjectId).sort()).toEqual(["number-sense", "shapes-space"]);
    expect(result.monthlyScores).toHaveLength(2);
    expect(result.monthlyScores.map((score) => score.subjectId).sort()).toEqual(["number-sense", "shapes-space"]);
  });

  it("never includes another child's history", async () => {
    await recordAnswer(baseAnswerInput({ childId: "child-other", subjectId: "number-sense", timestamp: 1000 }));

    const profile: ChildExportProfile = { id: "child-isolated", alias: "Robin", createdAt: 500, currentGrade: 2 };
    const result = await serializeChildExport(profile);

    expect(result.recentAnswers).toEqual([]);
    expect(result.monthlyScores).toEqual([]);
  });
});
