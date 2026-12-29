import { childStorageKey } from "@learncoreskills/profiles";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getRecentAnswers } from "../src/answered-questions.js";
import { META_STORE, openDatabase } from "../src/database.js";
import { migrateFromLocalStorageIfNeeded } from "../src/migrate-from-local-storage.js";
import { getMonthlyScores } from "../src/monthly-scores.js";

/** Each test needs a fresh "has migration already run" state — the `meta` store's single marker
 *  row is process-global (fake-indexeddb persists across `it()` blocks in one file), so clear it
 *  before every test rather than relying on distinct childIds the way other tests here isolate. */
beforeEach(async () => {
  const db = await openDatabase();
  const tx = db.transaction(META_STORE, "readwrite");
  tx.objectStore(META_STORE).delete("localStorageMigration");
  tx.objectStore(META_STORE).delete("signalsV2Migration");
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
});

function createInMemoryStore(): Storage {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  } as Storage;
}

function seedProfiles(store: Storage, childIds: string[]): void {
  store.setItem(
    "learncoreskills.profiles",
    JSON.stringify({
      children: childIds.map((id) => ({ id, alias: id, createdAt: 0, currentGrade: null })),
      activeChildId: childIds[0] ?? null,
    }),
  );
}

function seedSignals(store: Storage, childId: string, signals: unknown[]): void {
  store.setItem(childStorageKey(childId, "mastery-signals"), JSON.stringify(signals));
}

const resolveSubjectId = (competencyId: string): string | undefined =>
  competencyId === "addition" ? "number-sense" : undefined;

describe("migrateFromLocalStorageIfNeeded", () => {
  it("produces equivalent answeredQuestions/monthlyScores rows from legacy signals", async () => {
    const store = createInMemoryStore();
    const childId = "us3-migrate-child";
    seedProfiles(store, [childId]);
    seedSignals(store, childId, [
      {
        competencyId: "addition",
        grade: 2,
        correct: true,
        timeMs: 1200,
        timestamp: 1_790_208_000_000,
        questionId: "q1",
        correctAnswer: 4,
        submittedAnswer: 4,
      },
    ]);

    await migrateFromLocalStorageIfNeeded(resolveSubjectId, store);

    const recent = await getRecentAnswers(childId, "number-sense");
    expect(recent).toEqual([
      {
        id: `${childId}:number-sense:1790208000000:q1`,
        childId,
        subjectId: "number-sense",
        competencyId: "addition",
        grade: 2,
        questionId: "q1",
        correctAnswer: 4,
        submittedAnswer: 4,
        correct: true,
        timestamp: 1_790_208_000_000,
        timeTakenMs: 1200,
      },
    ]);

    const months = await getMonthlyScores(childId, "number-sense");
    expect(months).toMatchObject([{ yearMonth: "2026-09", attemptsCount: 1, correctCount: 1 }]);
  });

  it("is a no-op on a second call: no duplicate rows, existing rows untouched", async () => {
    const store = createInMemoryStore();
    const childId = "us3-migrate-idempotent";
    seedProfiles(store, [childId]);
    seedSignals(store, childId, [
      {
        competencyId: "addition",
        grade: 2,
        correct: true,
        timeMs: 1200,
        timestamp: 1_790_208_000_000,
        questionId: "q1",
        correctAnswer: 4,
        submittedAnswer: 4,
      },
    ]);

    await migrateFromLocalStorageIfNeeded(resolveSubjectId, store);
    await migrateFromLocalStorageIfNeeded(resolveSubjectId, store);

    const recent = await getRecentAnswers(childId, "number-sense");
    expect(recent).toHaveLength(1);

    const months = await getMonthlyScores(childId, "number-sense");
    expect(months).toEqual([months[0]]);
    expect(months[0]).toMatchObject({ attemptsCount: 1, correctCount: 1 });
  });

  it("completes cleanly with no error and still marks migration complete when no legacy keys are present", async () => {
    const store = createInMemoryStore();

    await expect(migrateFromLocalStorageIfNeeded(resolveSubjectId, store)).resolves.toBeUndefined();

    // A second call is still a no-op (marker was written even with nothing to migrate).
    await expect(migrateFromLocalStorageIfNeeded(resolveSubjectId, store)).resolves.toBeUndefined();
  });

  it("defaults resolveSubjectId to a function that resolves nothing, skipping every legacy signal", async () => {
    const store = createInMemoryStore();
    const childId = "us3-migrate-default-resolver";
    seedProfiles(store, [childId]);
    seedSignals(store, childId, [
      {
        competencyId: "addition",
        grade: 2,
        correct: true,
        timeMs: 1200,
        timestamp: 1_790_208_000_000,
        questionId: "q1",
        correctAnswer: 4,
        submittedAnswer: 4,
      },
    ]);

    await migrateFromLocalStorageIfNeeded(undefined, store);

    const recent = await getRecentAnswers(childId, "number-sense");
    expect(recent).toEqual([]);
  });

  it("skips a legacy signal whose competencyId cannot be resolved to a subject", async () => {
    const store = createInMemoryStore();
    const childId = "us3-migrate-unresolvable";
    seedProfiles(store, [childId]);
    seedSignals(store, childId, [
      {
        competencyId: "unknown-competency",
        grade: 2,
        correct: true,
        timeMs: 1200,
        timestamp: 1_790_208_000_000,
        questionId: "q1",
        correctAnswer: 4,
        submittedAnswer: 4,
      },
    ]);

    await migrateFromLocalStorageIfNeeded(resolveSubjectId, store);

    const subjects = await getRecentAnswers(childId, "number-sense");
    expect(subjects).toEqual([]);
  });

  it("stores a legacy signal recorded before correctAnswer/submittedAnswer existed with empty answers", async () => {
    const store = createInMemoryStore();
    const childId = "us3-migrate-incomplete";
    seedProfiles(store, [childId]);
    seedSignals(store, childId, [
      {
        competencyId: "addition",
        grade: 2,
        correct: true,
        timeMs: 1200,
        timestamp: 1_790_208_000_000,
        questionId: "q1",
      },
    ]);

    await migrateFromLocalStorageIfNeeded(resolveSubjectId, store);

    const recent = await getRecentAnswers(childId, "number-sense");
    expect(recent).toEqual([expect.objectContaining({ correctAnswer: "", submittedAnswer: "" })]);
  });

  it("migrates a legacy signal using the pre-rename tier field as grade", async () => {
    const store = createInMemoryStore();
    const childId = "us3-migrate-tier-rename";
    seedProfiles(store, [childId]);
    seedSignals(store, childId, [
      {
        competencyId: "addition",
        tier: 3,
        correct: false,
        timeMs: 900,
        timestamp: 1_790_208_000_000,
        questionId: "q1",
        correctAnswer: 5,
        submittedAnswer: 6,
      },
    ]);

    await migrateFromLocalStorageIfNeeded(resolveSubjectId, store);

    const recent = await getRecentAnswers(childId, "number-sense");
    expect(recent).toEqual([
      expect.objectContaining({ grade: 3, correctAnswer: 5, submittedAnswer: 6 }),
    ]);
  });

  it("removes the legacy key after commit, keeps it when a competency is unresolved, and reruns as a no-op", async () => {
    const store = createInMemoryStore();
    const childId = "us2-key-removal";
    seedProfiles(store, [childId]);
    const sig = (competencyId: string, questionId: string) => ({
      competencyId,
      grade: 1,
      correct: true,
      timeMs: 10,
      timestamp: 1_790_208_000_000,
      questionId,
      correctAnswer: 1,
      submittedAnswer: 1,
    });
    seedSignals(store, childId, [sig("addition", "q1"), sig("unknown", "q2")]);

    await migrateFromLocalStorageIfNeeded(resolveSubjectId, store);
    expect(store.getItem(childStorageKey(childId, "mastery-signals"))).not.toBeNull();

    seedSignals(store, childId, [sig("addition", "q1")]);
    await migrateFromLocalStorageIfNeeded(resolveSubjectId, store);
    expect(store.getItem(childStorageKey(childId, "mastery-signals"))).toBeNull();
    expect(await getRecentAnswers(childId, "number-sense")).toHaveLength(1);

    await migrateFromLocalStorageIfNeeded(resolveSubjectId, store);
    expect(await getRecentAnswers(childId, "number-sense")).toHaveLength(1);
    expect((await getMonthlyScores(childId, "number-sense"))[0]).toMatchObject({ attemptsCount: 1 });
  });

  it("runs even when the earlier localStorageMigration marker already exists, and keeps 50 per bucket", async () => {
    const db = await openDatabase();
    const markerTx = db.transaction(META_STORE, "readwrite");
    markerTx.objectStore(META_STORE).put({ id: "localStorageMigration", completedAt: 1 });
    await new Promise<void>((resolve) => {
      markerTx.oncomplete = () => resolve();
    });

    const store = createInMemoryStore();
    const childId = "us2-old-marker";
    seedProfiles(store, [childId]);
    seedSignals(
      store,
      childId,
      Array.from({ length: 60 }, (_, i) => ({
        competencyId: "addition",
        grade: 2,
        correct: true,
        timeMs: 10,
        timestamp: 1_790_208_000_000 + i,
        questionId: `q${i}`,
        correctAnswer: 1,
        submittedAnswer: 1,
      })),
    );

    await migrateFromLocalStorageIfNeeded(resolveSubjectId, store);

    const recent = await getRecentAnswers(childId, "number-sense");
    expect(recent).toHaveLength(50);
    expect(recent[0]?.questionId).toBe("q59");
    expect(store.getItem(childStorageKey(childId, "mastery-signals"))).toBeNull();
  });
});

describe("error paths", () => {
  it("rejects when the meta-store marker lookup request errors", async () => {
    const getSpy = vi.spyOn(IDBObjectStore.prototype, "get").mockImplementation(function () {
      const request = {} as IDBRequest;
      queueMicrotask(() => {
        Object.defineProperty(request, "error", { value: new Error("get boom"), configurable: true });
        request.onerror?.(new Event("error"));
      });
      return request;
    });

    await expect(
      migrateFromLocalStorageIfNeeded(resolveSubjectId, createInMemoryStore()),
    ).rejects.toThrow("get boom");

    getSpy.mockRestore();
  });

  it("rejects when the marker-write transaction errors", async () => {
    const db = await openDatabase();
    const realTransaction = db.transaction.bind(db);
    const transactionSpy = vi.spyOn(db, "transaction").mockImplementation((storeNames, mode) => {
      if (mode !== "readwrite") return realTransaction(storeNames, mode);
      const store = { put: vi.fn() };
      const tx = { objectStore: () => store } as unknown as IDBTransaction;
      Object.defineProperty(tx, "error", { value: new Error("marker tx boom"), configurable: true });
      setTimeout(() => tx.onerror?.(new Event("error")), 0);
      return tx;
    });

    await expect(
      migrateFromLocalStorageIfNeeded(resolveSubjectId, createInMemoryStore()),
    ).rejects.toThrow("marker tx boom");

    transactionSpy.mockRestore();
  });

  it("keeps the legacy key when a child's stored signals are corrupt JSON", async () => {
    const store = createInMemoryStore();
    seedProfiles(store, ["corrupt-child"]);
    store.setItem(childStorageKey("corrupt-child", "mastery-signals"), "{not json");

    await migrateFromLocalStorageIfNeeded(resolveSubjectId, store);

    expect(store.getItem(childStorageKey("corrupt-child", "mastery-signals"))).toBe("{not json");
    expect(await getRecentAnswers("corrupt-child", "number-sense")).toEqual([]);
  });

  it("treats an empty stored signals value as no signals, and tolerates a store without removeItem", async () => {
    const inner = createInMemoryStore();
    const store = { getItem: inner.getItem.bind(inner), setItem: inner.setItem.bind(inner) } as Storage;
    seedProfiles(store, ["empty-child", "timed-child"]);
    store.setItem(childStorageKey("empty-child", "mastery-signals"), "");
    seedSignals(store, "timed-child", [
      {
        competencyId: "addition",
        grade: 2,
        correct: true,
        timestamp: 5,
        questionId: "q1",
        correctAnswer: 3,
        submittedAnswer: 3,
        timeMs: 1234,
        activityKey: "count-1-5",
      },
    ]);

    await migrateFromLocalStorageIfNeeded(resolveSubjectId, store);

    expect(await getRecentAnswers("empty-child", "number-sense")).toEqual([]);
    expect(await getRecentAnswers("timed-child", "number-sense")).toEqual([
      expect.objectContaining({ timeTakenMs: 1234, activityKey: "count-1-5" }),
    ]);
  });
});

describe("legacy mastery signals with unusual values", () => {
  it("keeps the activity key and blanks an answer that is neither text nor a number", async () => {
    const childId = "signals-unusual-values";
    const store = createInMemoryStore();
    seedProfiles(store, [childId]);
    seedSignals(store, childId, [
      {
        competencyId: "addition",
        grade: 2,
        questionId: "q1",
        correctAnswer: { total: 4 },
        submittedAnswer: null,
        correct: false,
        timestamp: 1_700_000_000_000,
        activityKey: "coin-race",
      },
    ]);

    await migrateFromLocalStorageIfNeeded(() => "number-sense", store);

    const [entry] = await getRecentAnswers(childId, "number-sense");
    expect(entry).toMatchObject({ activityKey: "coin-race", correctAnswer: "", submittedAnswer: "" });
  });
});
