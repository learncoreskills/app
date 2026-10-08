import { getActiveChildId, listChildProfiles } from "@learncoreskills/profiles";
import { getRecentAnswers } from "@learncoreskills/progress-store";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { importAsNewProfile, importChild, importReplacingExisting } from "./importChild.js";

function jsonResponse(body: unknown): Response {
  return { ok: true, status: 200, json: async () => body } as Response;
}

function stubSubjectsIndex(): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      jsonResponse({
        subjects: [{ subjectId: "number-sense", displayName: "Number Sense", competencyIds: ["math.addition.mental"] }],
        generatedAt: "2026-09-25T00:00:00.000Z",
      }),
    ),
  );
}

beforeEach(() => {
  window.localStorage.clear();
  stubSubjectsIndex();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const validExportContent = JSON.stringify({
  schemaVersion: 4,
  exportedAt: 1000,
  profile: { id: "child-1", alias: "Alex", createdAt: 500, currentGrade: null },
  recentAnswers: [
    {
      id: "child-1:number-sense:999:q1",
      childId: "child-1",
      subjectId: "number-sense",
      competencyId: "math.addition.mental",
      grade: 1,
      questionId: "q1",
      correctAnswer: 7,
      submittedAnswer: 7,
      correct: true,
      timestamp: 999,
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
      lastUpdatedAt: 999,
    },
  ],
});

function jsonFile(content: string, name = "export.json"): File {
  return new File([content], name, { type: "application/json" });
}

describe("importChild", () => {
  it("creates a matching profile and progress history on a clean import", async () => {
    const result = await importChild(jsonFile(validExportContent));

    expect(result).toEqual({ status: "imported", childId: "child-1" });
    expect(listChildProfiles(window.localStorage)).toEqual([
      { id: "child-1", alias: "Alex", createdAt: 500, currentGrade: null },
    ]);
    expect(await getRecentAnswers("child-1", "number-sense")).toHaveLength(1);
    expect(getActiveChildId(window.localStorage)).toBe("child-1");
  });

  it("carries birthYear from the file into the created profile", async () => {
    const content = JSON.stringify({
      ...JSON.parse(validExportContent),
      profile: { id: "child-1", alias: "Alex", createdAt: 500, currentGrade: null, birthYear: 2019 },
    });
    await importChild(jsonFile(content));
    expect(listChildProfiles(window.localStorage)[0]?.birthYear).toBe(2019);
  });

  it("returns an 'unreadable' error when the file can't be read at all", async () => {
    const OriginalFileReader = globalThis.FileReader;
    class FailingFileReader extends OriginalFileReader {
      override readAsText(): void {
        setTimeout(() => this.onerror?.(new ProgressEvent("error") as ProgressEvent<FileReader>));
      }
    }
    vi.stubGlobal("FileReader", FailingFileReader);

    const result = await importChild(jsonFile(validExportContent));
    expect(result).toEqual({ status: "error", reason: "unreadable" });
  });

  it("returns an 'unreadable' error for invalid JSON text", async () => {
    const result = await importChild(jsonFile("not json at all {{{"));
    expect(result).toEqual({ status: "error", reason: "unreadable" });
  });

  it("returns an 'invalid-shape' error for a well-formed but unrelated JSON file", async () => {
    const result = await importChild(jsonFile(JSON.stringify({ hello: "world" })));
    expect(result).toEqual({ status: "error", reason: "invalid-shape" });
  });

  it("does not write anything on a parse error", async () => {
    await importChild(jsonFile("not json"));
    expect(listChildProfiles(window.localStorage)).toEqual([]);
  });

  it("returns a conflict, writing nothing, when the profile id already exists locally", async () => {
    await importChild(jsonFile(validExportContent));
    const second = await importChild(jsonFile(validExportContent));

    expect(second.status).toBe("conflict");
    if (second.status === "conflict") {
      expect(second.parsed.profile.id).toBe("child-1");
    }
    // still exactly one profile — the conflicting second import wrote nothing on its own
    expect(listChildProfiles(window.localStorage)).toHaveLength(1);
  });
});

describe("importChild storage failure", () => {
  it("leaves no profile or progress behind and reports storage-failed", async () => {
    const store = await import("@learncoreskills/progress-store");
    const spy = vi.spyOn(store, "restoreProgress").mockRejectedValueOnce(new Error("idb down"));

    const result = await importChild(jsonFile(validExportContent));

    spy.mockRestore();
    expect(result).toEqual({ status: "error", reason: "storage-failed" });
    expect(listChildProfiles(window.localStorage)).toHaveLength(0);
    expect(await store.getChildAnswers("child-1")).toEqual([]);
  });
});

describe("importAsNewProfile", () => {
  it("creates a second profile with a fresh id, leaving the original untouched", async () => {
    await importChild(jsonFile(validExportContent));
    const second = await importChild(jsonFile(validExportContent));
    expect(second.status).toBe("conflict");
    if (second.status !== "conflict") throw new Error("expected conflict");

    const newId = await importAsNewProfile(second.parsed);

    expect(newId).not.toBe("child-1");
    const profiles = listChildProfiles(window.localStorage);
    expect(profiles).toHaveLength(2);
    expect(profiles.find((p) => p.id === "child-1")).toBeDefined();
    expect(profiles.find((p) => p.id === newId)).toEqual({
      id: newId,
      alias: "Alex",
      createdAt: 500,
      currentGrade: null,
    });
    expect(await getRecentAnswers(newId, "number-sense")).toHaveLength(1);
  });
});

describe("importReplacingExisting", () => {
  it("overwrites the existing profile with the same id", async () => {
    await importChild(jsonFile(validExportContent));
    const second = await importChild(jsonFile(validExportContent));
    expect(second.status).toBe("conflict");
    if (second.status !== "conflict") throw new Error("expected conflict");

    const id = await importReplacingExisting(second.parsed);

    expect(id).toBe("child-1");
    expect(listChildProfiles(window.localStorage)).toEqual([
      { id: "child-1", alias: "Alex", createdAt: 500, currentGrade: null },
    ]);
    expect(await getRecentAnswers("child-1", "number-sense")).toHaveLength(1);
  });
});
