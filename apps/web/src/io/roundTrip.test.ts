import { computeActivityScore, computeCompetencyMastery } from "@learncoreskills/mastery-engine";
import { createChildProfile, deleteChildProfile, listChildProfiles } from "@learncoreskills/profiles";
import { deleteChildProgress, recordAnswer } from "@learncoreskills/progress-store";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { deriveReportTree } from "../report/reportTree.js";
import { clear, getSignals, hydrateProgress, isHydrated } from "../storage/progressCache.js";
import { DEFAULT_CAPTAIN } from "../domain/sea/captain.js";
import { deleteQuest, emptyQuest, getQuest, recordRound, updateQuest } from "../storage/quest.js";
import { exportChild } from "./exportChild.js";
import { importChild } from "./importChild.js";

function readBlobText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error as Error);
    reader.readAsText(blob);
  });
}

let exported: Blob | undefined;

beforeEach(() => {
  window.localStorage.clear();
  exported = undefined;
  (URL as unknown as { createObjectURL: (blob: Blob) => string }).createObjectURL = vi.fn((blob: Blob) => {
    exported = blob;
    return "blob:mock-url";
  });
  (URL as unknown as { revokeObjectURL: (url: string) => void }).revokeObjectURL = vi.fn();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ subjects: [], generatedAt: "x" }) }) as Response),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Everything a progress screen derives from the child's history. */
function snapshotOf(childId: string) {
  const signals = getSignals(childId);
  const comps = allCompetencies.slice(0, 3);
  return {
    signals,
    mastery: allCompetencies.map((c) => computeCompetencyMastery(signals, c)),
    activityScores: comps.flatMap((c) =>
      ["act-a", "act-b"].map((key) => computeActivityScore(signals, c, key, { isDefaultActivity: false })),
    ),
    report: deriveReportTree(signals, allCompetencies, 3, "en"),
  };
}

describe("export -> delete -> import round trip", () => {
  it("shows an identical report, mastery and activity scores afterwards", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const comps = allCompetencies.slice(0, 3);
    expect(comps).toHaveLength(3);

    let n = 0;
    for (const [ci, competency] of comps.entries()) {
      for (const grade of [1, 2]) {
        for (const activityKey of ["act-a", "act-b"]) {
          // More than 50 in one bucket: the oldest ten must be dropped by retention.
          const count = ci === 0 && grade === 1 && activityKey === "act-a" ? 60 : 8;
          for (let i = 0; i < count; i += 1) {
            n += 1;
            await recordAnswer({
              childId: child.id,
              subjectId: competency.subjectId,
              competencyId: competency.id,
              grade,
              questionId: `q${n}`,
              correctAnswer: 4,
              submittedAnswer: i % 3 === 0 ? 5 : 4,
              correct: i % 3 !== 0,
              timestamp: 1_700_000_000_000 + n * 1000,
              timeTakenMs: 1500,
              activityKey,
            });
          }
        }
      }
    }

    await hydrateProgress(child.id);
    const before = snapshotOf(child.id);
    expect(before.signals).toHaveLength(3 * 2 * 2 * 8 + 2 * 0 + (50 - 8));
    expect(before.activityScores.some((s) => s !== undefined)).toBe(true);

    await exportChild(child.id);
    const file = new File([await readBlobText(exported!)], "export.json");

    await deleteChildProgress(child.id);
    deleteChildProfile(window.localStorage, child.id);
    clear(child.id);
    expect(listChildProfiles(window.localStorage)).toHaveLength(0);
    expect(getSignals(child.id)).toEqual([]);

    const result = await importChild(file);
    expect(result).toEqual({ status: "imported", childId: child.id });
    expect(isHydrated(child.id)).toBe(true);
    expect(snapshotOf(child.id)).toEqual(before);
  });

  it("a child with no history still shows no results after the round trip", async () => {
    const child = createChildProfile(window.localStorage, "Sam");
    await hydrateProgress(child.id);
    await exportChild(child.id);
    const file = new File([await readBlobText(exported!)], "export.json");

    deleteChildProfile(window.localStorage, child.id);
    clear(child.id);
    await importChild(file);

    expect(getSignals(child.id)).toEqual([]);
    expect(deriveReportTree(getSignals(child.id), allCompetencies, 3, "en")).toEqual(
      deriveReportTree([], allCompetencies, 3, "en"),
    );
  });

  it("brings back the captain, the stars and the friends", async () => {
    const child = createChildProfile(window.localStorage, "Robin");
    updateQuest(child.id, (q) => ({ ...q, captain: { ...DEFAULT_CAPTAIN, hair: 3 }, friends: ["plouf", "zwip"], crew: ["zwip"], backfilled: true }));
    recordRound(child.id, "G2", "darts", { correct: 1, total: 10 });
    const before = getQuest(child.id);
    await exportChild(child.id);
    const file = new File([await readBlobText(exported!)], "export.json");
    deleteQuest(child.id);
    deleteChildProfile(window.localStorage, child.id);
    expect(getQuest(child.id)).toEqual(emptyQuest());

    expect(await importChild(file)).toEqual({ status: "imported", childId: child.id });
    expect(getQuest(child.id)).toEqual(before);
  });
});
