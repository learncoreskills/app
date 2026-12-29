import { recordAnswer } from "@learncoreskills/progress-store";
import { describe, expect, it } from "vitest";

import v1Fixture from "../tests/fixtures/v1.json" with { type: "json" };
import v2Fixture from "../tests/fixtures/v2.json" with { type: "json" };
import v3Fixture from "../tests/fixtures/v3.json" with { type: "json" };
import v4Fixture from "../tests/fixtures/v4.json" with { type: "json" };
import { parseChildExport } from "./parse.js";
import { serializeChildExport } from "./serialize.js";
import { CURRENT_SCHEMA_VERSION, type ChildExportFileV5, type ChildExportProfile } from "./types.js";

const validFile: ChildExportFileV5 = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  exportedAt: 12345,
  profile: { id: "child-1", alias: "Alex", createdAt: 1000, currentGrade: 3 },
  recentAnswers: [
    {
      id: "child-1:number-sense:2000:q1",
      childId: "child-1",
      subjectId: "number-sense",
      competencyId: "math.addition.mental",
      grade: 1,
      questionId: "q1",
      correctAnswer: 7,
      submittedAnswer: 7,
      correct: true,
      timestamp: 2000,
    },
  ],
  monthlyScores: [
    {
      id: "child-1:number-sense:1970-01",
      childId: "child-1",
      subjectId: "number-sense",
      yearMonth: "1970-01",
      attemptsCount: 1,
      correctCount: 1,
      isFrozen: false,
      lastUpdatedAt: 2000,
    },
  ],
};

/** Every legacy fixture's signals use `math.addition.mental` — resolves it to `number-sense`. */
const resolveSubjectId = (competencyId: string) =>
  competencyId === "math.addition.mental" ? "number-sense" : undefined;

describe("parseChildExport", () => {
  it("parses a current-version file successfully", () => {
    const result = parseChildExport(validFile);
    expect(result).toEqual({
      ok: true,
      data: {
        profile: validFile.profile,
        recentAnswers: validFile.recentAnswers,
        monthlyScores: validFile.monthlyScores,
      },
    });
  });

  it("parses a current-version file with empty history", () => {
    const result = parseChildExport({ ...validFile, recentAnswers: [], monthlyScores: [] });
    expect(result).toEqual({
      ok: true,
      data: { profile: validFile.profile, recentAnswers: [], monthlyScores: [] },
    });
  });

  it("never throws on a completely unrelated JSON value", () => {
    expect(() => parseChildExport({ some: "other", shape: 1 })).not.toThrow();
    expect(parseChildExport({ some: "other", shape: 1 })).toEqual({
      ok: false,
      reason: "invalid-shape",
    });
  });

  it("rejects a non-object value", () => {
    expect(parseChildExport("just a string")).toEqual({ ok: false, reason: "invalid-shape" });
    expect(parseChildExport(null)).toEqual({ ok: false, reason: "invalid-shape" });
    expect(parseChildExport(42)).toEqual({ ok: false, reason: "invalid-shape" });
  });

  it("rejects a file with profile.id missing", () => {
    const { profile, ...rest } = validFile;
    void profile;
    const result = parseChildExport({ ...rest, profile: { alias: "Alex", createdAt: 1000 } });
    expect(result).toEqual({ ok: false, reason: "invalid-shape" });
  });

  it("rejects a file whose recentAnswers field is not an array", () => {
    const result = parseChildExport({ ...validFile, recentAnswers: "not-an-array" });
    expect(result).toEqual({ ok: false, reason: "invalid-shape" });
  });

  it("rejects a file whose monthlyScores field is not an array", () => {
    const result = parseChildExport({ ...validFile, monthlyScores: "not-an-array" });
    expect(result).toEqual({ ok: false, reason: "invalid-shape" });
  });

  it("rejects a file whose profile field is not an object", () => {
    const result = parseChildExport({ ...validFile, profile: "not-an-object" });
    expect(result).toEqual({ ok: false, reason: "invalid-shape" });
  });

  it("rejects a file whose profile.alias is not a string", () => {
    const result = parseChildExport({
      ...validFile,
      profile: { ...validFile.profile, alias: 42 },
    });
    expect(result).toEqual({ ok: false, reason: "invalid-shape" });
  });

  it("rejects a file whose profile.createdAt is not a number", () => {
    const result = parseChildExport({
      ...validFile,
      profile: { ...validFile.profile, createdAt: "not-a-number" },
    });
    expect(result).toEqual({ ok: false, reason: "invalid-shape" });
  });

  // This is the test that actually enforces the compatibility contract
  // (contracts/child-export-file.md "Fixture tests") — one real, byte-for-byte example file per
  // released schema version, asserted to still parse successfully against whatever
  // CURRENT_SCHEMA_VERSION is today. A future migration change that breaks this fixture fails
  // CI, not just a future manual check. The v1/v2/v3 fixtures predate `correctAnswer`/
  // `submittedAnswer` (032-indexeddb-persistence) — every signal in them is incomplete and thus
  // skipped by the v3->v4 migration step, never fabricated (mirrors
  // progress-store's migrateFromLocalStorageIfNeeded), so recentAnswers/monthlyScores come out
  // empty even though the profile itself still migrates successfully.
  it("parses the v1 fixture file successfully, dropping its pre-correctAnswer signals", () => {
    const result = parseChildExport(v1Fixture, resolveSubjectId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.profile).toEqual({
      id: "fixture-child-1",
      alias: "Sample Child",
      createdAt: 1757750400000,
      currentGrade: null,
    });
    expect(result.data.recentAnswers).toEqual([]);
    expect(result.data.monthlyScores).toEqual([]);
  });

  it("parses a v1 file with no resolveSubjectId argument at all, defaulting to resolving nothing", () => {
    const result = parseChildExport(v1Fixture);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.recentAnswers).toEqual([]);
    expect(result.data.monthlyScores).toEqual([]);
  });

  it("parses the v2 fixture file successfully, preserving currentGrade and dropping its pre-correctAnswer signals", () => {
    const result = parseChildExport(v2Fixture, resolveSubjectId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.profile.currentGrade).toBe(2);
    expect(result.data.recentAnswers).toEqual([]);
    expect(result.data.monthlyScores).toEqual([]);
  });

  it("parses the v3 fixture file successfully, dropping its pre-correctAnswer signals", () => {
    const result = parseChildExport(v3Fixture, resolveSubjectId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.profile.currentGrade).toBe(3);
    expect(result.data.recentAnswers).toEqual([]);
    expect(result.data.monthlyScores).toEqual([]);
  });

  it("migrates a v3 file whose signals do carry correctAnswer/submittedAnswer into bounded recentAnswers/monthlyScores", () => {
    const fileWithCompleteSignals = {
      ...v3Fixture,
      masterySignals: v3Fixture.masterySignals.map((signal) => ({
        ...signal,
        correctAnswer: 7,
        submittedAnswer: 7,
      })),
    };
    const result = parseChildExport(fileWithCompleteSignals, resolveSubjectId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.recentAnswers).toHaveLength(fileWithCompleteSignals.masterySignals.length);
    for (const entry of result.data.recentAnswers) {
      expect(entry.childId).toBe("fixture-child-3");
      expect(entry.subjectId).toBe("number-sense");
    }
    expect(result.data.monthlyScores.length).toBeGreaterThan(0);
  });

  it("trims a migrated subject's history to 50 and freezes a month once a later month's signal appears", () => {
    const augustSignal = {
      competencyId: "math.addition.mental",
      grade: 1,
      correct: true,
      timeMs: 1000,
      timestamp: 1_754_006_400_000, // August 2025
      questionId: "aug-q1",
      correctAnswer: 7,
      submittedAnswer: 7,
    };
    // 51 September signals: the 51st both trims recentAnswers down to 50 (byOldestFirst) and hits
    // the monthly 50-attempts cap (the attemptsCount < MAX_ATTEMPTS_PER_MONTH branch's false arm).
    const septemberSignals = Array.from({ length: 51 }, (_, i) => ({
      competencyId: "math.addition.mental",
      grade: 1,
      correct: true,
      timeMs: 1000,
      // The first two share a timestamp with ids "sep-q0"/"sep-q1" (ascending) and the last two
      // share a timestamp with ids "sep-q50"/"sep-q49" (descending) — exercises byOldestFirst's
      // id tie-break in both directions once trimming needs to pick which of a same-millisecond
      // pair is oldest.
      timestamp: 1_756_684_800_000 + Math.min(i, 49) * 1000,
      questionId: `sep-q${i}`,
      correctAnswer: 7,
      submittedAnswer: 7,
    })).reverse();
    const octoberSignal = {
      competencyId: "math.addition.mental",
      grade: 1,
      correct: false,
      timeMs: 1000,
      timestamp: 1_759_363_200_000, // October 2025 — rolls the month over, freezing September's row
      questionId: "oct-q1",
      correctAnswer: 7,
      submittedAnswer: 6,
    };
    const julySignal = {
      competencyId: "math.addition.mental",
      grade: 1,
      correct: true,
      timeMs: 1000,
      timestamp: 1_751_328_000_000, // July 2025
      questionId: "jul-q1",
      correctAnswer: 7,
      submittedAnswer: 7,
    };
    // Unsorted input — replaySignalsIntoV4 must sort by timestamp itself before bucketing, and
    // the fixture's own monthly-score sort must run for 4 months in a non-monotonic insertion
    // order (exercising both directions of its yearMonth comparator).
    const fileWithManySignals = {
      ...v3Fixture,
      masterySignals: [octoberSignal, ...septemberSignals, julySignal, augustSignal],
    };

    const result = parseChildExport(fileWithManySignals, resolveSubjectId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.recentAnswers).toHaveLength(50);
    expect(result.data.recentAnswers.some((entry) => entry.questionId === "aug-q1")).toBe(false);
    expect(result.data.recentAnswers.some((entry) => entry.questionId === "oct-q1")).toBe(true);

    expect(result.data.monthlyScores).toHaveLength(4);
    expect(result.data.monthlyScores.map((score) => score.yearMonth)).toEqual([
      "2025-07",
      "2025-08",
      "2025-09",
      "2025-10",
    ]);
    const september = result.data.monthlyScores.find((score) => score.yearMonth === "2025-09");
    const october = result.data.monthlyScores.find((score) => score.yearMonth === "2025-10");
    expect(september).toMatchObject({ isFrozen: true, attemptsCount: 50, correctCount: 50 });
    expect(october).toMatchObject({ isFrozen: false, attemptsCount: 1, correctCount: 0 });
  });

  it("drops a legacy signal whose competencyId cannot be resolved to a subjectId", () => {
    const fileWithCompleteSignals = {
      ...v3Fixture,
      masterySignals: v3Fixture.masterySignals.map((signal) => ({
        ...signal,
        correctAnswer: 7,
        submittedAnswer: 7,
      })),
    };
    const result = parseChildExport(fileWithCompleteSignals, () => undefined);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.recentAnswers).toEqual([]);
    expect(result.data.monthlyScores).toEqual([]);
  });

  it("parses the v4 fixture file as-is (current version, no migration needed)", () => {
    const result = parseChildExport(v4Fixture);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.profile.currentGrade).toBe(4);
    expect(result.data.recentAnswers).toEqual(v4Fixture.recentAnswers);
    expect(result.data.monthlyScores).toEqual(v4Fixture.monthlyScores);
  });

  it("round-trips profile.birthYear, accepts null, and a v4 file without it still parses", () => {
    const withYear = parseChildExport({ ...validFile, profile: { ...validFile.profile, birthYear: 2019 } });
    expect(withYear.ok && withYear.data.profile.birthYear).toBe(2019);
    const withNull = parseChildExport({ ...validFile, profile: { ...validFile.profile, birthYear: null } });
    expect(withNull.ok && withNull.data.profile.birthYear).toBeNull();
    const without = parseChildExport(validFile);
    expect(without.ok && "birthYear" in without.data.profile).toBe(false);
  });

  it.each([2019.5, "2019", 1800, 3000])("rejects an invalid profile.birthYear (%s)", (birthYear) => {
    const result = parseChildExport({ ...validFile, profile: { ...validFile.profile, birthYear } });
    expect(result).toEqual({ ok: false, reason: "invalid-shape" });
  });

  it("rejects a file whose profile.currentGrade is out of range", () => {
    const result = parseChildExport({
      ...validFile,
      profile: { ...validFile.profile, currentGrade: 6 },
    });
    expect(result).toEqual({ ok: false, reason: "invalid-shape" });
  });

  it("rejects a file whose profile.currentGrade is not an integer", () => {
    const result = parseChildExport({
      ...validFile,
      profile: { ...validFile.profile, currentGrade: 2.5 },
    });
    expect(result).toEqual({ ok: false, reason: "invalid-shape" });
  });

  it("accepts a file whose profile.currentGrade is explicitly null", () => {
    const result = parseChildExport({
      ...validFile,
      profile: { ...validFile.profile, currentGrade: null },
    });
    expect(result.ok).toBe(true);
  });

  it('accepts a file whose profile.currentGrade is "P" (017-baseline-mastery-tracking)', () => {
    const result = parseChildExport({
      ...validFile,
      profile: { ...validFile.profile, currentGrade: "P" },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.profile.currentGrade).toBe("P");
  });

  it("rejects a file whose schemaVersion is missing entirely", () => {
    const { schemaVersion, ...rest } = validFile;
    void schemaVersion;
    expect(parseChildExport(rest)).toEqual({ ok: false, reason: "invalid-shape" });
  });

  it("rejects a file whose schemaVersion is not a number", () => {
    const result = parseChildExport({ ...validFile, schemaVersion: "1" });
    expect(result).toEqual({ ok: false, reason: "invalid-shape" });
  });

  it("rejects a file whose schemaVersion is zero or negative", () => {
    expect(parseChildExport({ ...validFile, schemaVersion: 0 })).toEqual({
      ok: false,
      reason: "invalid-shape",
    });
    expect(parseChildExport({ ...validFile, schemaVersion: -1 })).toEqual({
      ok: false,
      reason: "invalid-shape",
    });
  });

  it("rejects a file whose schemaVersion is not an integer", () => {
    const result = parseChildExport({ ...validFile, schemaVersion: 1.5 });
    expect(result).toEqual({ ok: false, reason: "invalid-shape" });
  });

  it("refuses a file newer than the current app understands, rather than guessing", () => {
    const result = parseChildExport({ ...validFile, schemaVersion: 999 });
    expect(result).toEqual({ ok: false, reason: "unsupported-newer-version" });
  });

  // "unsupported-older-version" has no reachable input today: OLDEST_SUPPORTED_SCHEMA_VERSION is
  // still 1 (v1 files must keep importing, per specs/011 FR-005), so no schemaVersion between 1
  // and CURRENT_SCHEMA_VERSION falls below it. Becomes reachable and testable only once a future
  // change deliberately drops support for an old version — see migrations.ts.
});

// quickstart.md US4 scenarios 1-3: export -> import round-trips a child's profile, recent
// history, and monthly scores exactly.
describe("serializeChildExport -> parseChildExport round-trip", () => {
  it("round-trips a child's profile, recent history, and monthly scores exactly", async () => {
    const childId = "round-trip-child";
    await recordAnswer({
      childId,
      subjectId: "number-sense",
      competencyId: "math.addition.mental",
      grade: 1,
      questionId: "q1",
      correctAnswer: 7,
      submittedAnswer: 7,
      correct: true,
      timestamp: 1000,
    });
    await recordAnswer({
      childId,
      subjectId: "number-sense",
      competencyId: "math.addition.mental",
      grade: 2,
      questionId: "q2",
      correctAnswer: 9,
      submittedAnswer: 8,
      correct: false,
      timestamp: 2000,
    });

    const profile: ChildExportProfile = { id: childId, alias: "Robin", createdAt: 500, currentGrade: 2 };
    const exported = await serializeChildExport(profile);

    // Simulates a real export -> file -> import round-trip: serialize, then re-parse the
    // JSON-round-tripped result (JSON.parse(JSON.stringify(...)), the same transformation a real
    // downloaded/re-uploaded file goes through).
    const reparsed = JSON.parse(JSON.stringify(exported)) as unknown;
    const result = parseChildExport(reparsed);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.profile).toEqual(exported.profile);
    expect(result.data.recentAnswers).toEqual(exported.recentAnswers);
    expect(result.data.monthlyScores).toEqual(exported.monthlyScores);
  });

  it("keeps activityKey through export -> import, and an answer without it stays without it", async () => {
    const childId = "round-trip-activity";
    const base = {
      childId,
      subjectId: "number-sense",
      competencyId: "math.addition.mental",
      grade: 1,
      correctAnswer: 7,
      submittedAnswer: 7,
      correct: true,
    };
    await recordAnswer({ ...base, questionId: "tagged", timestamp: 1000, activityKey: "count-1-5" });
    await recordAnswer({ ...base, questionId: "untagged", timestamp: 2000 });

    const exported = await serializeChildExport({ id: childId, alias: "Kit", createdAt: 500, currentGrade: 1 });
    const result = parseChildExport(JSON.parse(JSON.stringify(exported)) as unknown);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const byQuestion = Object.fromEntries(result.data.recentAnswers.map((a) => [a.questionId, a]));
    expect(byQuestion.tagged?.activityKey).toBe("count-1-5");
    expect(byQuestion.untagged?.activityKey).toBeUndefined();
  });

  it("imports a file whose answers carry no activityKey (the v4 fixture)", () => {
    const result = parseChildExport(v4Fixture);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.recentAnswers.every((a) => a.activityKey === undefined)).toBe(true);
  });
});

describe("4 -> 5 migration (057 alias map, ids resolved at read time)", () => {
  const answer = (competencyId: string, questionId: string) => ({
    id: `child-1:number-sense:${questionId}`,
    childId: "child-1",
    subjectId: "number-sense",
    competencyId,
    grade: 1,
    questionId,
    correctAnswer: 1,
    submittedAnswer: 1,
    correct: true,
    timestamp: 3000,
  });
  const v4File = {
    ...validFile,
    schemaVersion: 4,
    recentAnswers: [
      answer("math.addition.mental", "old"),
      answer("math.skill.g1-op-1", "new"),
      answer("math.unmapped.legacy-id", "unmapped"),
    ],
  };

  it("keeps old, new and unmapped competency ids exactly as exported (never rewritten or dropped)", () => {
    const result = parseChildExport(v4File);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.recentAnswers.map((a) => a.competencyId)).toEqual([
      "math.addition.mental",
      "math.skill.g1-op-1",
      "math.unmapped.legacy-id",
    ]);
    expect(result.data.recentAnswers).toEqual(v4File.recentAnswers);
    expect(result.data.monthlyScores).toEqual(v4File.monthlyScores);
  });

  it("is idempotent: importing a v5 file equals importing the v4 file it came from", () => {
    const first = parseChildExport(v4File);
    const second = parseChildExport({ ...v4File, schemaVersion: 5 });
    expect(second).toEqual(first);
  });

  it("accepts an injected resolveCompetencyIds without using it to change data", () => {
    const resolve = (id: string) => (id === "math.addition.mental" ? ["math.skill.g1-op-1"] : []);
    expect(parseChildExport(v4File, () => undefined, resolve)).toEqual(parseChildExport(v4File));
  });

  it("still imports every older-version fixture", () => {
    for (const fixture of [v1Fixture, v2Fixture, v3Fixture, v4Fixture]) {
      expect(parseChildExport(fixture, () => "number-sense").ok).toBe(true);
    }
  });
});
