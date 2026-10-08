import { describe, expect, it, vi } from "vitest";

import {
  byOldestFirst,
  getChildAnswers,
  getRecentAnswers,
  insertAnsweredQuestion,
} from "../src/answered-questions.js";
import { openDatabase } from "../src/database.js";
import type { AnsweredQuestionEntry } from "../src/types.js";

function makeEntry(overrides: Partial<AnsweredQuestionEntry> = {}): AnsweredQuestionEntry {
  const timestamp = overrides.timestamp ?? Date.now();
  const childId = overrides.childId ?? "child-1";
  const subjectId = overrides.subjectId ?? "number-sense";
  const questionId = overrides.questionId ?? `q-${timestamp}`;
  return {
    id: `${childId}:${subjectId}:${timestamp}:${questionId}`,
    childId,
    subjectId,
    competencyId: "addition",
    grade: 2,
    questionId,
    correctAnswer: 4,
    submittedAnswer: 4,
    correct: true,
    timestamp,
    ...overrides,
  };
}

describe("insertAnsweredQuestion / getRecentAnswers", () => {
  it("makes a recorded answer retrievable for a child with no prior history in a subject", async () => {
    const childId = "us1-fresh-child";
    const entry = makeEntry({ childId });

    await insertAnsweredQuestion(entry);
    const recent = await getRecentAnswers(childId, entry.subjectId);

    expect(recent).toEqual([entry]);
  });

  it("drops the oldest entry (by timestamp) once a 51st is recorded, keeping exactly 50", async () => {
    const childId = "us1-cap-child";
    const subjectId = "number-sense";
    const baseTimestamp = 1_700_000_000_000;

    for (let i = 0; i < 50; i++) {
      await insertAnsweredQuestion(
        makeEntry({ childId, subjectId, timestamp: baseTimestamp + i, questionId: `q${i}` }),
      );
    }

    const beforeOverflow = await getRecentAnswers(childId, subjectId);
    expect(beforeOverflow).toHaveLength(50);
    expect(beforeOverflow.some((e) => e.questionId === "q0")).toBe(true);

    await insertAnsweredQuestion(
      makeEntry({ childId, subjectId, timestamp: baseTimestamp + 50, questionId: "q50" }),
    );

    const afterOverflow = await getRecentAnswers(childId, subjectId);
    expect(afterOverflow).toHaveLength(50);
    expect(afterOverflow.some((e) => e.questionId === "q0")).toBe(false);
    expect(afterOverflow.some((e) => e.questionId === "q50")).toBe(true);
  });

  it("tie-breaks equal timestamps by id when trimming the oldest entry over the cap", async () => {
    const childId = "us1-tiebreak-child";
    const subjectId = "number-sense";
    const sharedTimestamp = 1_700_000_100_000;

    // Two entries share the oldest timestamp; 48 more at distinct later timestamps bring the
    // subject to exactly 50. Inserting one more (51st, newest) forces a trim, and since the two
    // tied-timestamp entries are the oldest, the tie-break by id decides which of them is dropped
    // ("tie-a" sorts before "tie-b" lexically, so "tie-a" is treated as older and dropped).
    await insertAnsweredQuestion(
      makeEntry({ childId, subjectId, timestamp: sharedTimestamp, questionId: "tie-b" }),
    );
    await insertAnsweredQuestion(
      makeEntry({ childId, subjectId, timestamp: sharedTimestamp, questionId: "tie-a" }),
    );
    for (let i = 0; i < 48; i++) {
      await insertAnsweredQuestion(
        makeEntry({ childId, subjectId, timestamp: sharedTimestamp + 1 + i, questionId: `q${i}` }),
      );
    }

    await insertAnsweredQuestion(
      makeEntry({ childId, subjectId, timestamp: sharedTimestamp + 100, questionId: "newest" }),
    );

    const recent = await getRecentAnswers(childId, subjectId);
    expect(recent).toHaveLength(50);
    expect(recent.some((e) => e.id === `${childId}:${subjectId}:${sharedTimestamp}:tie-b`)).toBe(
      true,
    );
    expect(recent.some((e) => e.id === `${childId}:${subjectId}:${sharedTimestamp}:tie-a`)).toBe(
      false,
    );
  });

  it("keeps two children's histories in the same subject independent", async () => {
    const subjectId = "shared-subject";
    const entryA = makeEntry({ childId: "us1-child-a", subjectId, questionId: "a1" });
    const entryB = makeEntry({ childId: "us1-child-b", subjectId, questionId: "b1" });

    await insertAnsweredQuestion(entryA);
    await insertAnsweredQuestion(entryB);

    expect(await getRecentAnswers("us1-child-a", subjectId)).toEqual([entryA]);
    expect(await getRecentAnswers("us1-child-b", subjectId)).toEqual([entryB]);
  });
});

describe("per-bucket retention", () => {
  it("keeps the latest 50 of 60 answers in one bucket and leaves other buckets untouched", async () => {
    const childId = "bucket-child";
    const base = 1_700_000_000_000;
    for (let i = 0; i < 60; i++) {
      await insertAnsweredQuestion(makeEntry({ childId, timestamp: base + i, questionId: `a${i}` }));
    }
    for (let i = 0; i < 3; i++) {
      await insertAnsweredQuestion(
        makeEntry({ childId, grade: 3, timestamp: base + i, questionId: `g${i}` }),
      );
      await insertAnsweredQuestion(
        makeEntry({ childId, activityKey: "other", timestamp: base + i, questionId: `k${i}` }),
      );
    }

    const all = await getChildAnswers(childId);
    expect(all.filter((e) => e.grade === 2 && !e.activityKey)).toHaveLength(50);
    expect(all.some((e) => e.questionId === "a9")).toBe(false);
    expect(all.some((e) => e.questionId === "a10")).toBe(true);
    expect(all.filter((e) => e.grade === 3)).toHaveLength(3);
    expect(all.filter((e) => e.activityKey === "other")).toHaveLength(3);
  });
});

describe("getChildAnswers", () => {
  it("returns all retained rows across subjects, oldest first, scoped to the child", async () => {
    const a = makeEntry({ childId: "gca-1", subjectId: "s1", timestamp: 20, questionId: "x" });
    const b = makeEntry({ childId: "gca-1", subjectId: "s2", timestamp: 10, questionId: "y" });
    const other = makeEntry({ childId: "gca-2", timestamp: 5, questionId: "z" });
    await insertAnsweredQuestion(a);
    await insertAnsweredQuestion(b);
    await insertAnsweredQuestion(other);

    expect(await getChildAnswers("gca-1")).toEqual([b, a]);
    expect(await getChildAnswers("gca-none")).toEqual([]);
  });
});

describe("error paths", () => {
  it("rejects getRecentAnswers when the underlying getAll request errors", async () => {
    const db = await openDatabase();
    const getAllSpy = vi.spyOn(IDBIndex.prototype, "getAll").mockImplementation(function () {
      const request = {} as IDBRequest;
      queueMicrotask(() => {
        Object.defineProperty(request, "error", { value: new Error("getAll boom"), configurable: true });
        request.onerror?.(new Event("error"));
      });
      return request;
    });

    await expect(getRecentAnswers("err-child", "err-subject")).rejects.toThrow("getAll boom");

    getAllSpy.mockRestore();
    void db;
  });

  it("rejects insertAnsweredQuestion when the transaction errors", async () => {
    const db = await openDatabase();
    const transactionSpy = vi.spyOn(db, "transaction").mockImplementation(() => {
      const store = {
        put: vi.fn(),
        delete: vi.fn(),
        index: () => ({
          getAll: () => {
            const request = {} as IDBRequest<AnsweredQuestionEntry[]>;
            queueMicrotask(() => {
              Object.defineProperty(request, "result", { value: [], configurable: true });
              request.onsuccess?.(new Event("success"));
            });
            return request;
          },
        }),
      };
      const tx = { objectStore: () => store } as unknown as IDBTransaction;
      Object.defineProperty(tx, "error", { value: new Error("tx boom"), configurable: true });
      setTimeout(() => tx.onerror?.(new Event("error")), 0);
      return tx;
    });

    await expect(
      insertAnsweredQuestion(makeEntry({ childId: "err-tx-child" })),
    ).rejects.toThrow("tx boom");

    transactionSpy.mockRestore();
  });
});

describe("byOldestFirst", () => {
  it("orders by timestamp, tie-broken by id in both directions", () => {
    const older = makeEntry({ timestamp: 1, questionId: "older" });
    const newer = makeEntry({ timestamp: 2, questionId: "newer" });
    expect(byOldestFirst(older, newer)).toBeLessThan(0);
    expect(byOldestFirst(newer, older)).toBeGreaterThan(0);

    const tieA = makeEntry({ timestamp: 1, questionId: "a" });
    const tieB = makeEntry({ timestamp: 1, questionId: "b" });
    expect(byOldestFirst(tieA, tieB)).toBeLessThan(0);
    expect(byOldestFirst(tieB, tieA)).toBeGreaterThan(0);
  });
});
