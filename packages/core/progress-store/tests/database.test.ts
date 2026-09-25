import { describe, expect, it, vi } from "vitest";

import {
  ANSWERED_QUESTIONS_STORE,
  CHILD_SUBJECT_INDEX,
  META_STORE,
  MONTHLY_SCORES_STORE,
  openDatabase,
} from "../src/database.js";

describe("openDatabase", () => {
  it("creates all three object stores with the correct key paths and indexes on first open, and reopening does not re-trigger onupgradeneeded or destroy existing data", async () => {
    const db = await openDatabase();

    expect(Array.from(db.objectStoreNames).sort()).toEqual(
      [ANSWERED_QUESTIONS_STORE, MONTHLY_SCORES_STORE, META_STORE].sort(),
    );

    const schemaTx = db.transaction(
      [ANSWERED_QUESTIONS_STORE, MONTHLY_SCORES_STORE, META_STORE],
      "readonly",
    );

    const answeredQuestions = schemaTx.objectStore(ANSWERED_QUESTIONS_STORE);
    expect(answeredQuestions.keyPath).toBe("id");
    expect(Array.from(answeredQuestions.indexNames).sort()).toEqual(
      [CHILD_SUBJECT_INDEX, "timestamp"].sort(),
    );

    const monthlyScores = schemaTx.objectStore(MONTHLY_SCORES_STORE);
    expect(monthlyScores.keyPath).toBe("id");
    expect(Array.from(monthlyScores.indexNames)).toEqual([CHILD_SUBJECT_INDEX]);

    const meta = schemaTx.objectStore(META_STORE);
    expect(meta.keyPath).toBe("id");
    expect(Array.from(meta.indexNames)).toEqual([]);

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(META_STORE, "readwrite");
      tx.objectStore(META_STORE).put({ id: "localStorageMigration", completedAt: 123 });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    // Re-opening (the shared cached promise, per database.ts) must not re-run onupgradeneeded
    // or drop the row just written.
    const reopened = await openDatabase();
    expect(reopened).toBe(db);

    const row = await new Promise<unknown>((resolve, reject) => {
      const tx = reopened.transaction(META_STORE, "readonly");
      const request = tx.objectStore(META_STORE).get("localStorageMigration");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    expect(row).toEqual({ id: "localStorageMigration", completedAt: 123 });
  });

  it("rejects when the underlying indexedDB.open request errors", async () => {
    vi.resetModules();
    const openSpy = vi.spyOn(indexedDB, "open").mockImplementation(() => {
      const request = {} as IDBOpenDBRequest;
      queueMicrotask(() => {
        Object.defineProperty(request, "error", { value: new Error("boom"), configurable: true });
        request.onerror?.(new Event("error"));
      });
      return request;
    });

    const { openDatabase: freshOpenDatabase } = await import("../src/database.js");
    await expect(freshOpenDatabase()).rejects.toThrow("boom");

    openSpy.mockRestore();
  });
});
