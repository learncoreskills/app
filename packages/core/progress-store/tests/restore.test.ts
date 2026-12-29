import { describe, expect, it, vi } from "vitest";

import { openDatabase } from "../src/database.js";

import { getChildAnswers, getMonthlyScores, getRecentAnswers } from "../src/index.js";
import { restoreProgress } from "../src/restore.js";
import type { AnsweredQuestionEntry, MonthlyScore } from "../src/types.js";

describe("restoreProgress", () => {
  it("writes recentAnswers and monthlyScores rows verbatim, no recomputation", async () => {
    const childId = "restore-verbatim-child";
    const answer: AnsweredQuestionEntry = {
      id: `${childId}:number-sense:1000:q1`,
      childId,
      subjectId: "number-sense",
      competencyId: "addition",
      grade: 2,
      questionId: "q1",
      correctAnswer: 4,
      submittedAnswer: 4,
      correct: true,
      timestamp: 1000,
    };
    const score: MonthlyScore = {
      id: `${childId}:number-sense:1970-01`,
      childId,
      subjectId: "number-sense",
      yearMonth: "1970-01",
      attemptsCount: 37,
      correctCount: 30,
      isFrozen: true,
      lastUpdatedAt: 1000,
    };

    await restoreProgress(childId, [answer], [score]);

    expect(await getRecentAnswers(childId, "number-sense")).toEqual([answer]);
    expect(await getMonthlyScores(childId, "number-sense")).toEqual([score]);
  });

  it("only writes rows belonging to childId, skipping any mismatched rows in the given arrays", async () => {
    const childId = "restore-scoped-child";
    const otherChildAnswer: AnsweredQuestionEntry = {
      id: "other-child:number-sense:1000:q1",
      childId: "other-child",
      subjectId: "number-sense",
      competencyId: "addition",
      grade: 2,
      questionId: "q1",
      correctAnswer: 4,
      submittedAnswer: 4,
      correct: true,
      timestamp: 1000,
    };
    const otherChildScore: MonthlyScore = {
      id: "other-child:number-sense:1970-01",
      childId: "other-child",
      subjectId: "number-sense",
      yearMonth: "1970-01",
      attemptsCount: 1,
      correctCount: 1,
      isFrozen: false,
      lastUpdatedAt: 1000,
    };

    await restoreProgress(childId, [otherChildAnswer], [otherChildScore]);

    expect(await getRecentAnswers(childId, "number-sense")).toEqual([]);
    expect(await getRecentAnswers("other-child", "number-sense")).toEqual([]);
    expect(await getMonthlyScores(childId, "number-sense")).toEqual([]);
    expect(await getMonthlyScores("other-child", "number-sense")).toEqual([]);
  });

  it("succeeds with empty recentAnswers/monthlyScores arrays (a child with no history)", async () => {
    await expect(restoreProgress("restore-empty-child", [], [])).resolves.toBeUndefined();
  });

  it("replaces the child's existing rows and applies per-bucket retention to incoming rows", async () => {
    const childId = "restore-replace-child";
    const row = (i: number, extra: Partial<AnsweredQuestionEntry> = {}): AnsweredQuestionEntry => ({
      id: `${childId}:number-sense:${i}:q${i}`,
      childId,
      subjectId: "number-sense",
      competencyId: "addition",
      grade: 2,
      questionId: `q${i}`,
      correctAnswer: 4,
      submittedAnswer: 4,
      correct: true,
      timestamp: i,
      ...extra,
    });

    await restoreProgress(childId, [row(1000)], []);
    const incoming = Array.from({ length: 60 }, (_, i) => row(i + 1));
    await restoreProgress(childId, incoming, []);

    const all = await getChildAnswers(childId);
    expect(all).toHaveLength(50);
    expect(all.some((e) => e.timestamp === 1000)).toBe(false);
    expect(all[0]?.timestamp).toBe(11);
  });

  it("buckets old rows lacking grade/activity from file contents only", async () => {
    const childId = "restore-old-child";
    const old = {
      id: `${childId}:number-sense:1:q1`,
      childId,
      subjectId: "number-sense",
      competencyId: "addition",
      grade: 1,
      questionId: "q1",
      correctAnswer: 1,
      submittedAnswer: 1,
      correct: true,
      timestamp: 1,
    } as AnsweredQuestionEntry;
    await restoreProgress(childId, [old], []);
    expect(await getChildAnswers(childId)).toEqual([old]);
  });

  it("rejects when reading the child's existing rows errors", async () => {
    const getAllSpy = vi.spyOn(IDBIndex.prototype, "getAll").mockImplementation(() => {
      const request = {} as IDBRequest;
      queueMicrotask(() => {
        Object.defineProperty(request, "error", { value: new Error("getAll boom"), configurable: true });
        request.onerror?.(new Event("error"));
      });
      return request;
    });

    await expect(restoreProgress("restore-getall-error-child", [], [])).rejects.toThrow("getAll boom");

    getAllSpy.mockRestore();
  });

  it("rejects when the transaction errors", async () => {
    const db = await openDatabase();
    const realTransaction = db.transaction.bind(db);
    const transactionSpy = vi.spyOn(db, "transaction").mockImplementation((storeNames, mode) => {
      if (mode !== "readwrite") return realTransaction(storeNames, mode);
      const index = {
        getAll: () => {
          const request = {} as IDBRequest;
          queueMicrotask(() => {
            Object.defineProperty(request, "result", { value: [], configurable: true });
            request.onsuccess?.(new Event("success"));
            setTimeout(() => tx.onerror?.(new Event("error")), 0);
          });
          return request;
        },
      };
      const store = { index: () => index, put: vi.fn(), delete: vi.fn() };
      const tx = { objectStore: () => store } as unknown as IDBTransaction;
      Object.defineProperty(tx, "error", { value: new Error("restore tx boom"), configurable: true });
      return tx;
    });

    await expect(restoreProgress("restore-tx-error-child", [], [])).rejects.toThrow("restore tx boom");

    transactionSpy.mockRestore();
  });
});
