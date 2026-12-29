import { describe, expect, it, vi } from "vitest";

import { openDatabase } from "../src/database.js";
import {
  deleteChildProgress,
  getCurrentMonthScore,
  getMonthlyScores,
  getRecentAnswers,
  getSubjectsWithHistory,
  recordAnswer,
} from "../src/index.js";

describe("getSubjectsWithHistory", () => {
  it("returns both subject ids for a child with entries in two subjects", async () => {
    const childId = "us1-index-two-subjects";

    await recordAnswer({
      childId,
      subjectId: "number-sense",
      competencyId: "addition",
      grade: 2,
      questionId: "q1",
      correctAnswer: 4,
      submittedAnswer: 4,
      correct: true,
      timestamp: 1_700_000_000_000,
    });
    await recordAnswer({
      childId,
      subjectId: "geometry",
      competencyId: "shapes",
      grade: 2,
      questionId: "q2",
      correctAnswer: "circle",
      submittedAnswer: "circle",
      correct: true,
      timestamp: 1_700_000_000_001,
    });

    const subjects = await getSubjectsWithHistory(childId);
    expect(subjects.sort()).toEqual(["geometry", "number-sense"]);
  });

  it("returns an empty list for a child with no history", async () => {
    const subjects = await getSubjectsWithHistory("us1-index-no-history-child");
    expect(subjects).toEqual([]);
  });

  it("rejects when the underlying cursor request errors", async () => {
    const openCursorSpy = vi.spyOn(IDBIndex.prototype, "openCursor").mockImplementation(() => {
      const request = {} as IDBRequest;
      queueMicrotask(() => {
        Object.defineProperty(request, "error", { value: new Error("cursor boom"), configurable: true });
        request.onerror?.(new Event("error"));
      });
      return request;
    });

    await expect(getSubjectsWithHistory("us1-index-cursor-error-child")).rejects.toThrow(
      "cursor boom",
    );

    openCursorSpy.mockRestore();
  });
});

describe("recordAnswer", () => {
  it("records an entry retrievable via getRecentAnswers", async () => {
    const childId = "us1-index-record";
    const subjectId = "number-sense";

    await recordAnswer({
      childId,
      subjectId,
      competencyId: "addition",
      grade: 3,
      questionId: "q1",
      correctAnswer: 7,
      submittedAnswer: 6,
      correct: false,
      timestamp: 1_700_000_000_500,
    });

    const recent = await getRecentAnswers(childId, subjectId);
    expect(recent).toEqual([
      {
        id: `${childId}:${subjectId}:1700000000500:q1`,
        childId,
        subjectId,
        competencyId: "addition",
        grade: 3,
        questionId: "q1",
        correctAnswer: 7,
        submittedAnswer: 6,
        correct: false,
        timestamp: 1_700_000_000_500,
      },
    ]);
  });

  it("round-trips timeTakenMs via getRecentAnswers when the caller supplies it (FR-009)", async () => {
    const childId = "us4-index-record-time-taken";
    const subjectId = "number-sense";

    await recordAnswer({
      childId,
      subjectId,
      competencyId: "addition",
      grade: 3,
      questionId: "q1",
      correctAnswer: 7,
      submittedAnswer: 7,
      correct: true,
      timestamp: 1_700_000_000_600,
      timeTakenMs: 4200,
    });

    const recent = await getRecentAnswers(childId, subjectId);
    expect(recent).toEqual([
      expect.objectContaining({ questionId: "q1", timeTakenMs: 4200 }),
    ]);
  });

  it("also updates the current month's score in the same call (US2)", async () => {
    const childId = "us2-index-record";
    const subjectId = "number-sense";
    const timestamp = 1_790_208_000_000; // 2026-09-24

    await recordAnswer({
      childId,
      subjectId,
      competencyId: "addition",
      grade: 3,
      questionId: "q1",
      correctAnswer: 7,
      submittedAnswer: 7,
      correct: true,
      timestamp,
    });

    const current = await getCurrentMonthScore(childId, subjectId, "2026-09");
    expect(current).toMatchObject({ attemptsCount: 1, correctCount: 1, isFrozen: false });
  });

  it("is atomic: a failure partway through leaves neither the answeredQuestions insert nor the monthlyScores update applied", async () => {
    const childId = "us2-index-atomic";
    const subjectId = "number-sense";
    const timestamp = 1_790_208_000_000;

    const putSpy = vi
      .spyOn(IDBObjectStore.prototype, "put")
      .mockImplementationOnce(function (this: IDBObjectStore) {
        // First put() call is the answeredQuestions insert; let it queue, then abort the shared
        // transaction so neither store's write commits.
        const request = {} as IDBRequest;
        queueMicrotask(() => {
          this.transaction.abort();
        });
        return request;
      });

    await expect(
      recordAnswer({
        childId,
        subjectId,
        competencyId: "addition",
        grade: 3,
        questionId: "q1",
        correctAnswer: 7,
        submittedAnswer: 7,
        correct: true,
        timestamp,
      }),
    ).rejects.toBeDefined();

    putSpy.mockRestore();

    const recent = await getRecentAnswers(childId, subjectId);
    const current = await getCurrentMonthScore(childId, subjectId, "2026-09");
    expect(recent).toEqual([]);
    expect(current).toBeUndefined();
  });
});

describe("deleteChildProgress", () => {
  it("removes all of one child's rows and leaves another child's rows untouched", async () => {
    const childId = "polish-delete-child";
    const otherChildId = "polish-delete-other-child";
    const subjectId = "number-sense";
    const timestamp = 1_790_208_000_000; // 2026-09-24

    await recordAnswer({
      childId,
      subjectId,
      competencyId: "addition",
      grade: 2,
      questionId: "q1",
      correctAnswer: 4,
      submittedAnswer: 4,
      correct: true,
      timestamp,
    });
    await recordAnswer({
      childId: otherChildId,
      subjectId,
      competencyId: "addition",
      grade: 2,
      questionId: "q1",
      correctAnswer: 4,
      submittedAnswer: 4,
      correct: true,
      timestamp,
    });

    await deleteChildProgress(childId);

    expect(await getRecentAnswers(childId, subjectId)).toEqual([]);
    expect(await getMonthlyScores(childId, subjectId)).toEqual([]);

    expect(await getRecentAnswers(otherChildId, subjectId)).toHaveLength(1);
    expect(await getMonthlyScores(otherChildId, subjectId)).toHaveLength(1);
  });
});

describe("isStorageAvailable / storage-unavailable fallback (FR-015)", () => {
  it("resolves false without throwing, and recordAnswer does not throw uncaught, when indexedDB.open fails", async () => {
    // A fresh module instance is required: `openDatabase`'s cached promise is already resolved
    // from earlier tests in this file, so a spy installed now would never be consulted otherwise
    // (mirrors database.test.ts's "rejects when the underlying indexedDB.open request errors").
    vi.resetModules();
    const openSpy = vi.spyOn(indexedDB, "open").mockImplementation(() => {
      const request = {} as IDBOpenDBRequest;
      queueMicrotask(() => {
        Object.defineProperty(request, "error", { value: new Error("open boom"), configurable: true });
        request.onerror?.(new Event("error"));
      });
      return request;
    });

    const fresh = await import("../src/index.js");

    await expect(fresh.isStorageAvailable()).resolves.toBe(false);

    await expect(
      fresh.recordAnswer({
        childId: "us3-storage-unavailable",
        subjectId: "number-sense",
        competencyId: "addition",
        grade: 2,
        questionId: "q1",
        correctAnswer: 4,
        submittedAnswer: 4,
        correct: true,
        timestamp: 1_790_208_000_000,
      }),
    ).rejects.toBeDefined();

    openSpy.mockRestore();

    // The failed open must not permanently poison the shared database promise — a later call
    // (once the underlying condition clears) succeeds normally.
    await expect(fresh.isStorageAvailable()).resolves.toBe(true);
  });
});

describe("recordAnswer activityKey", () => {
  it("stores activityKey when supplied and omits the field when not", async () => {
    const childId = "us3-activity-key";
    const base = {
      childId,
      subjectId: "number-sense",
      competencyId: "addition",
      grade: 2,
      correctAnswer: 4,
      submittedAnswer: 4,
      correct: true,
    };
    await recordAnswer({ ...base, questionId: "tagged", timestamp: 1_700_000_000_000, activityKey: "count-1-5" });
    await recordAnswer({ ...base, questionId: "plain", timestamp: 1_700_000_000_001 });

    const answers = await getRecentAnswers(childId, "number-sense");
    expect(answers.find((a) => a.questionId === "tagged")?.activityKey).toBe("count-1-5");
    expect(answers.find((a) => a.questionId === "plain")).not.toHaveProperty("activityKey");
  });
});

describe("transaction error paths", () => {
  it("rejects deleteChildProgress when the transaction errors", async () => {
    const db = await openDatabase();
    const realTransaction = db.transaction.bind(db);
    const spy = vi.spyOn(db, "transaction").mockImplementation((storeNames, mode) => {
      if (mode !== "readwrite") return realTransaction(storeNames, mode);
      const index = { openCursor: () => ({}) as IDBRequest };
      const store = { index: () => index };
      const tx = { objectStore: () => store } as unknown as IDBTransaction;
      Object.defineProperty(tx, "error", { value: new Error("delete tx boom"), configurable: true });
      setTimeout(() => tx.onerror?.(new Event("error")), 0);
      return tx;
    });

    await expect(deleteChildProgress("index-delete-tx-error")).rejects.toThrow("delete tx boom");

    spy.mockRestore();
  });
});

describe("recordAnswer optional details", () => {
  it("stores the optional fields when they are given", async () => {
    const childId = "optional-details";
    const details = { timeTakenMs: 1200, activityKey: "coin-race", attempts: 2, help: "hint" as const, misconception: "counts-coins" };

    await recordAnswer({
      childId,
      subjectId: "number-sense",
      competencyId: "addition",
      grade: 2,
      questionId: "q1",
      correctAnswer: 4,
      submittedAnswer: 4,
      correct: true,
      timestamp: 1_700_000_000_000,
      ...details,
    });

    const [entry] = await getRecentAnswers(childId, "number-sense");
    expect(entry).toMatchObject(details);
  });
});
