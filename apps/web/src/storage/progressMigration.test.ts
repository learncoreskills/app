import { childStorageKey, createChildProfile } from "@learncoreskills/profiles";
import { getRecentAnswers } from "@learncoreskills/progress-store";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getSignals } from "./progressCache.js";
import { runProgressMigration } from "./progressMigration.js";

function jsonResponse(body: unknown): Response {
  return { ok: true, status: 200, json: async () => body } as Response;
}

/** The migration's "already run" marker lives in a single global `meta` row (progress-store's
 *  shared fake-indexeddb instance persists across every test file in this suite), so it must be
 *  cleared before each test here — otherwise an earlier file's migration run makes every test in
 *  this file see a no-op. `getRecentAnswers` is called first (harmless no-op query) purely to
 *  ensure the database/its `meta` store already exist before opening a raw transaction on it —
 *  `progress-store` doesn't re-export `openDatabase` itself. */
async function clearMigrationMarker(): Promise<void> {
  await getRecentAnswers("bootstrap-schema", "bootstrap-schema");

  const dbRequest = indexedDB.open("learncoreskills");
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    dbRequest.onsuccess = () => resolve(dbRequest.result);
    dbRequest.onerror = () => reject(dbRequest.error);
  });
  const tx = db.transaction("meta", "readwrite");
  tx.objectStore("meta").delete("localStorageMigration");
  tx.objectStore("meta").delete("signalsV2Migration");
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

beforeEach(async () => {
  window.localStorage.clear();
  await clearMigrationMarker();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("runProgressMigration", () => {
  it("maps a legacy signal's competencyId to its subjectId using the fetched subjects index", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          subjects: [
            {
              subjectId: "math",
              displayName: "Mathematics",
              competencyIds: ["math.addition.mental"],
            },
          ],
          generatedAt: "2026-09-25T00:00:00.000Z",
        }),
      ),
    );

    const child = createChildProfile(window.localStorage, "Alex");
    window.localStorage.setItem(
      childStorageKey(child.id, "mastery-signals"),
      JSON.stringify([
        {
          competencyId: "math.addition.mental",
          grade: 2,
          correct: true,
          timeMs: 1000,
          timestamp: 1_790_208_000_000,
          questionId: "q1",
          correctAnswer: 4,
          submittedAnswer: 4,
        },
      ]),
    );

    await runProgressMigration();

    const recent = await getRecentAnswers(child.id, "math");
    expect(recent).toHaveLength(1);
    expect(recent[0]).toMatchObject({ competencyId: "math.addition.mental", subjectId: "math" });
  });

  it("skips legacy signals when the subjects index fetch fails, without throwing", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 500 }) as Response));

    const child = createChildProfile(window.localStorage, "Alex");
    window.localStorage.setItem(
      childStorageKey(child.id, "mastery-signals"),
      JSON.stringify([
        {
          competencyId: "math.addition.mental",
          grade: 2,
          correct: true,
          timeMs: 1000,
          timestamp: 1_790_208_000_000,
          questionId: "q1",
          correctAnswer: 4,
          submittedAnswer: 4,
        },
      ]),
    );

    await expect(runProgressMigration()).resolves.toBeUndefined();

    const recent = await getRecentAnswers(child.id, "math");
    expect(recent).toEqual([]);
  });
});

describe("legacy mastery-signals carry-over (063 US2)", () => {
  it("shows a pre-update log (tier shape) unchanged after hydrate, removes the key, and is a no-op on rerun", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          subjects: [{ subjectId: "math", displayName: "Mathematics", competencyIds: ["math.addition.mental"] }],
          generatedAt: "2026-09-25T00:00:00.000Z",
        }),
      ),
    );
    const child = createChildProfile(window.localStorage, "Alex");
    const key = childStorageKey(child.id, "mastery-signals");
    window.localStorage.setItem(
      key,
      JSON.stringify([
        { competencyId: "math.addition.mental", tier: 2, correct: true, timeMs: 1000, timestamp: 1_790_208_000_000, questionId: "q1" },
      ]),
    );

    await runProgressMigration();

    expect(getSignals(child.id)).toEqual([
      expect.objectContaining({ competencyId: "math.addition.mental", grade: 2, correct: true, timeMs: 1000, questionId: "q1" }),
    ]);
    expect(window.localStorage.getItem(key)).toBeNull();

    await runProgressMigration();
    expect(getSignals(child.id)).toHaveLength(1);
    expect(await getRecentAnswers(child.id, "math")).toHaveLength(1);
  });
});
