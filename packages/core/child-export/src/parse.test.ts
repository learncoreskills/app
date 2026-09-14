import { describe, expect, it } from "vitest";

import v1Fixture from "../tests/fixtures/v1.json" with { type: "json" };
import { parseChildExport } from "./parse.js";
import { CURRENT_SCHEMA_VERSION, type ChildExportFileV1 } from "./types.js";

const validFile: ChildExportFileV1 = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  exportedAt: 12345,
  profile: { id: "child-1", alias: "Alex", createdAt: 1000 },
  masterySignals: [
    {
      competencyId: "math.addition.mental",
      tier: 1,
      correct: true,
      timeMs: 1500,
      timestamp: 2000,
      questionId: "q1",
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
  it("parses the v1 fixture file successfully against the current schema version", () => {
    const result = parseChildExport(v1Fixture);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.profile).toEqual({
      id: "fixture-child-1",
      alias: "Sample Child",
      createdAt: 1757750400000,
    });
    expect(result.data.masterySignals).toHaveLength(3);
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

  // "unsupported-older-version" (both the OLDEST_SUPPORTED_SCHEMA_VERSION guard and the
  // no-registered-migration-step defensive branch in parse.ts) has no reachable input today:
  // CURRENT_SCHEMA_VERSION === OLDEST_SUPPORTED_SCHEMA_VERSION === 1, and schemaVersion must
  // already be a positive integer, so 1 is the only value that isn't already "invalid-shape" or
  // "unsupported-newer-version". Both branches become reachable and testable the moment a real
  // schema v2 ships and support for v1 is later dropped — see migrations.ts.
});
