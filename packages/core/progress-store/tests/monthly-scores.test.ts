import { describe, expect, it, vi } from "vitest";

import { openDatabase } from "../src/database.js";
import { restoreProgress } from "../src/restore.js";
import type { MonthlyScore } from "../src/types.js";
import {
  getCurrentMonthScore,
  getMonthlyScores,
  upsertMonthlyScoreForAnswer,
} from "../src/monthly-scores.js";

const SEPTEMBER = 1_790_208_000_000; // 2026-09-24
const OCTOBER = 1_793_404_800_000; // 2026-10-31

describe("upsertMonthlyScoreForAnswer", () => {
  it("updates the current month's attemptsCount/correctCount on each answer", async () => {
    const childId = "us2-monthly-current";
    const subjectId = "number-sense";

    await upsertMonthlyScoreForAnswer(childId, subjectId, SEPTEMBER, true);
    await upsertMonthlyScoreForAnswer(childId, subjectId, SEPTEMBER + 1000, false);

    const current = await getCurrentMonthScore(childId, subjectId, "2026-09");
    expect(current).toMatchObject({
      yearMonth: "2026-09",
      attemptsCount: 2,
      correctCount: 1,
      isFrozen: false,
    });
  });

  it("freezes the prior month's row and starts a new current-month row after rollover", async () => {
    const childId = "us2-monthly-rollover";
    const subjectId = "number-sense";

    await upsertMonthlyScoreForAnswer(childId, subjectId, SEPTEMBER, true);
    await upsertMonthlyScoreForAnswer(childId, subjectId, SEPTEMBER + 1000, true);
    await upsertMonthlyScoreForAnswer(childId, subjectId, OCTOBER, false);

    const scores = await getMonthlyScores(childId, subjectId);
    expect(scores).toEqual([
      expect.objectContaining({
        yearMonth: "2026-09",
        attemptsCount: 2,
        correctCount: 2,
        isFrozen: true,
      }),
      expect.objectContaining({
        yearMonth: "2026-10",
        attemptsCount: 1,
        correctCount: 0,
        isFrozen: false,
      }),
    ]);

    // Frozen row's values never change thereafter.
    await upsertMonthlyScoreForAnswer(childId, subjectId, OCTOBER + 1000, true);
    const afterFurtherOctober = await getMonthlyScores(childId, subjectId);
    const september = afterFurtherOctober.find((s) => s.yearMonth === "2026-09");
    expect(september).toMatchObject({ attemptsCount: 2, correctCount: 2, isFrozen: true });
  });

  it("does not increment attemptsCount past 50 for a single child/subject/month", async () => {
    const childId = "us2-monthly-cap";
    const subjectId = "number-sense";

    for (let i = 0; i < 55; i++) {
      await upsertMonthlyScoreForAnswer(childId, subjectId, SEPTEMBER + i, true);
    }

    const current = await getCurrentMonthScore(childId, subjectId, "2026-09");
    expect(current?.attemptsCount).toBe(50);
    expect(current?.correctCount).toBe(50);
  });

  it("getMonthlyScores returns months in chronological order and never a zero-attempt row", async () => {
    const childId = "us2-monthly-order";
    const subjectId = "geometry";

    await upsertMonthlyScoreForAnswer(childId, subjectId, OCTOBER, true);
    await upsertMonthlyScoreForAnswer(childId, subjectId, SEPTEMBER, true);

    const scores = await getMonthlyScores(childId, subjectId);
    expect(scores.map((s) => s.yearMonth)).toEqual(["2026-09", "2026-10"]);
    for (const score of scores) {
      expect(score.attemptsCount).toBeGreaterThan(0);
    }
  });

  it("getCurrentMonthScore returns undefined when there is no activity yet this month", async () => {
    const current = await getCurrentMonthScore(
      "us2-monthly-no-activity",
      "number-sense",
      "2026-09",
    );
    expect(current).toBeUndefined();
  });
});

describe("error paths", () => {
  it("rejects getMonthlyScores when the underlying getAll request errors", async () => {
    const getAllSpy = vi.spyOn(IDBIndex.prototype, "getAll").mockImplementation(function () {
      const request = {} as IDBRequest;
      queueMicrotask(() => {
        Object.defineProperty(request, "error", { value: new Error("getAll boom"), configurable: true });
        request.onerror?.(new Event("error"));
      });
      return request;
    });

    await expect(getMonthlyScores("err-child", "err-subject")).rejects.toThrow("getAll boom");

    getAllSpy.mockRestore();
  });

  it("rejects upsertMonthlyScoreForAnswer when the transaction errors", async () => {
    const db = await openDatabase();
    const transactionSpy = vi.spyOn(db, "transaction").mockImplementation(() => {
      const store = {
        put: vi.fn(),
        index: () => ({
          getAll: () => {
            const request = {} as IDBRequest<unknown[]>;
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
      upsertMonthlyScoreForAnswer("err-tx-child", "err-subject", SEPTEMBER, true),
    ).rejects.toThrow("tx boom");

    transactionSpy.mockRestore();
  });
});

describe("getMonthlyScores ordering", () => {
  it("sorts by yearMonth even when primary-key order disagrees", async () => {
    const childId = "us2-monthly-sort-order";
    const subjectId = "geometry";
    const row = (id: string, yearMonth: string): MonthlyScore => ({
      id: `${childId}:${id}`,
      childId,
      subjectId,
      yearMonth,
      attemptsCount: 1,
      correctCount: 1,
      isFrozen: true,
      lastUpdatedAt: 1,
    });

    await restoreProgress(childId, [], [row("a", "2026-10"), row("b", "2026-09"), row("c", "2026-11")]);

    const scores = await getMonthlyScores(childId, subjectId);
    expect(scores.map((s) => s.yearMonth)).toEqual(["2026-09", "2026-10", "2026-11"]);
  });
});
