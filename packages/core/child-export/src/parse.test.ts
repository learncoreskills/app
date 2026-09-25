import { describe, expect, it } from "vitest";

import v1Fixture from "../tests/fixtures/v1.json" with { type: "json" };
import v2Fixture from "../tests/fixtures/v2.json" with { type: "json" };
import v3Fixture from "../tests/fixtures/v3.json" with { type: "json" };
import { parseChildExport } from "./parse.js";
import { CURRENT_SCHEMA_VERSION, type ChildExportFileV3 } from "./types.js";

const validFile: ChildExportFileV3 = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  exportedAt: 12345,
  profile: { id: "child-1", alias: "Alex", createdAt: 1000, currentGrade: 3 },
  masterySignals: [
    {
      competencyId: "math.addition.mental",
      grade: 1,
      correct: true,
      timeMs: 1500,
      timestamp: 2000,
      questionId: "q1",
      correctAnswer: 7,
      submittedAnswer: 7,
    },
  ],
};

describe("parseChildExport", () => {
  it("parses a current-version file successfully", () => {
    const result = parseChildExport(validFile);
    expect(result).toEqual({
      ok: true,
      data: { profile: validFile.profile, masterySignals: validFile.masterySignals },
    });
  });

  it("parses a current-version file with an empty signal log", () => {
    const result = parseChildExport({ ...validFile, masterySignals: [] });
    expect(result).toEqual({ ok: true, data: { profile: validFile.profile, masterySignals: [] } });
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

  it("rejects a file whose masterySignals field is not an array", () => {
    const result = parseChildExport({ ...validFile, masterySignals: "not-an-array" });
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
  // CI, not just a future manual check.
  it("parses the v1 fixture file successfully, migrating currentGrade to null and tier to grade", () => {
    const result = parseChildExport(v1Fixture);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.profile).toEqual({
      id: "fixture-child-1",
      alias: "Sample Child",
      createdAt: 1757750400000,
      currentGrade: null,
    });
    expect(result.data.masterySignals).toHaveLength(3);
    for (const signal of result.data.masterySignals) {
      expect(signal).toHaveProperty("grade");
      expect(signal).not.toHaveProperty("tier");
    }
  });

  it("parses the v2 fixture file successfully, preserving currentGrade and migrating tier to grade", () => {
    const result = parseChildExport(v2Fixture);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.profile.currentGrade).toBe(2);
    expect(result.data.masterySignals).toHaveLength(2);
    for (const signal of result.data.masterySignals) {
      expect(signal).toHaveProperty("grade");
      expect(signal).not.toHaveProperty("tier");
    }
  });

  it("parses the v3 fixture file as-is (current version, no migration needed)", () => {
    const result = parseChildExport(v3Fixture);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.profile.currentGrade).toBe(3);
    expect(result.data.masterySignals).toEqual(v3Fixture.masterySignals);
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
