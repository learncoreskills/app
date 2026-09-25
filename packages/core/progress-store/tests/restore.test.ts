import { describe, expect, it } from "vitest";

import { getMonthlyScores, getRecentAnswers } from "../src/index.js";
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
});
