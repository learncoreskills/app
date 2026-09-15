import { getActiveChildId, listChildProfiles } from "@learncoreskills/profiles";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readMasterySignals } from "../storage/masterySignals.js";
import {
  importAsNewProfile,
  importChild,
  importReplacingExisting,
} from "./importChild.js";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const validExportContent = JSON.stringify({
  schemaVersion: 1,
  exportedAt: 1000,
  profile: { id: "child-1", alias: "Alex", createdAt: 500 },
  masterySignals: [
    {
      competencyId: "math.addition.mental",
      tier: 1,
      correct: true,
      timeMs: 1000,
      timestamp: 999,
      questionId: "q1",
    },
  ],
});

function jsonFile(content: string, name = "export.json"): File {
  return new File([content], name, { type: "application/json" });
}

describe("importChild", () => {
  it("creates a matching profile and signal log on a clean import", async () => {
    const result = await importChild(jsonFile(validExportContent));

    expect(result).toEqual({ status: "imported", childId: "child-1" });
    expect(listChildProfiles(window.localStorage)).toEqual([
      { id: "child-1", alias: "Alex", createdAt: 500, currentGrade: null },
    ]);
    expect(readMasterySignals("child-1")).toHaveLength(1);
    expect(getActiveChildId(window.localStorage)).toBe("child-1");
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

describe("importAsNewProfile", () => {
  it("creates a second profile with a fresh id, leaving the original untouched", async () => {
    await importChild(jsonFile(validExportContent));
    const second = await importChild(jsonFile(validExportContent));
    expect(second.status).toBe("conflict");
    if (second.status !== "conflict") throw new Error("expected conflict");

    const newId = importAsNewProfile(second.parsed);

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
    expect(readMasterySignals(newId)).toHaveLength(1);
  });
});

describe("importReplacingExisting", () => {
  it("overwrites the existing profile with the same id", async () => {
    await importChild(jsonFile(validExportContent));
    const second = await importChild(jsonFile(validExportContent));
    expect(second.status).toBe("conflict");
    if (second.status !== "conflict") throw new Error("expected conflict");

    const id = importReplacingExisting(second.parsed);

    expect(id).toBe("child-1");
    expect(listChildProfiles(window.localStorage)).toEqual([
      { id: "child-1", alias: "Alex", createdAt: 500, currentGrade: null },
    ]);
    expect(readMasterySignals("child-1")).toHaveLength(1);
  });
});
