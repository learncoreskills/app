import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { describe, expect, it } from "vitest";

import { serializeChildExport } from "./serialize.js";
import { CURRENT_SCHEMA_VERSION, type ChildExportProfile } from "./types.js";

const profile: ChildExportProfile = { id: "child-1", alias: "Alex", createdAt: 1000 };

const signals: MasterySignal[] = [
  {
    competencyId: "math.addition.mental",
    tier: 1,
    correct: true,
    timeMs: 1500,
    timestamp: 2000,
    questionId: "q1",
  },
];

describe("serializeChildExport", () => {
  it("always writes the current schema version", () => {
    const result = serializeChildExport(profile, signals);
    expect(result.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
  });

  it("copies the profile fields verbatim", () => {
    const result = serializeChildExport(profile, signals);
    expect(result.profile).toEqual({ id: "child-1", alias: "Alex", createdAt: 1000 });
  });

  it("copies the mastery signal log verbatim, unfiltered", () => {
    const result = serializeChildExport(profile, signals);
    expect(result.masterySignals).toEqual(signals);
  });

  it("succeeds for a child with no recorded signals yet", () => {
    const result = serializeChildExport(profile, []);
    expect(result.masterySignals).toEqual([]);
  });

  it("stamps exportedAt with the current time", () => {
    const before = Date.now();
    const result = serializeChildExport(profile, signals);
    const after = Date.now();
    expect(result.exportedAt).toBeGreaterThanOrEqual(before);
    expect(result.exportedAt).toBeLessThanOrEqual(after);
  });
});
