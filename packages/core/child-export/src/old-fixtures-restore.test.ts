import { getChildAnswers, restoreProgress } from "@learncoreskills/progress-store";
import { describe, expect, it } from "vitest";

import v1Fixture from "../tests/fixtures/v1.json" with { type: "json" };
import v2Fixture from "../tests/fixtures/v2.json" with { type: "json" };
import v3Fixture from "../tests/fixtures/v3.json" with { type: "json" };
import v4Fixture from "../tests/fixtures/v4.json" with { type: "json" };
import { parseChildExport } from "./parse.js";

const resolveSubjectId = () => "number-sense";

/** Parses an old export, restores it into the single store and returns what readers would load. */
async function importAndLoad(file: unknown, childId: string) {
  const result = parseChildExport(file, resolveSubjectId);
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error("parse failed");
  const { recentAnswers, monthlyScores, profile } = result.data;
  await restoreProgress(
    profile.id,
    recentAnswers.map((a) => ({ ...a, childId })),
    monthlyScores.map((s) => ({ ...s, childId })),
  );
  return { parsed: result.data, loaded: await getChildAnswers(childId) };
}

describe("old export files import into the single store (schema v1-v4)", () => {
  it.each([
    ["v1", v1Fixture],
    ["v2", v2Fixture],
    ["v3", v3Fixture],
  ])("%s: imports without error and loads exactly the rows it yielded, inventing none", async (_name, fixture) => {
    const { parsed, loaded } = await importAndLoad(fixture, (fixture as { profile: { id: string } }).profile.id);
    expect(loaded).toHaveLength(parsed.recentAnswers.length);
    // These fixtures predate answers (no correctAnswer/submittedAnswer), so they yield no rows.
    expect(loaded).toEqual([]);
  });

  it("v3 with complete signals: rows keep their grade and bucket by what the file contains (no activityKey invented)", async () => {
    const complete = {
      ...v3Fixture,
      masterySignals: v3Fixture.masterySignals.map((signal) => ({
        ...signal,
        correctAnswer: 7,
        submittedAnswer: signal.correct ? 7 : 6,
      })),
    };
    const { loaded } = await importAndLoad(complete, complete.profile.id);
    expect(loaded.length).toBe(v3Fixture.masterySignals.length);
    expect(loaded.map((r) => r.grade).sort()).toEqual(
      v3Fixture.masterySignals.map((s) => s.grade).sort(),
    );
    expect(loaded.every((r) => r.activityKey === undefined)).toBe(true);
  });

  it("v4: its recent answers load as displayed history", async () => {
    const { loaded } = await importAndLoad(v4Fixture, v4Fixture.profile.id);
    expect(loaded.map((r) => r.questionId).sort()).toEqual(v4Fixture.recentAnswers.map((r) => r.questionId).sort());
  });
});
