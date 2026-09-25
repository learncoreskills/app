import { describe, expect, it, vi } from "vitest";

import { getRecentAnswers, getSubjectsWithHistory, recordAnswer } from "../src/index.js";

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
    const openCursorSpy = vi
      .spyOn(IDBIndex.prototype, "openCursor")
      .mockImplementation(function (this: IDBIndex) {
        const request = { error: new Error("cursor boom") } as unknown as IDBRequest;
        queueMicrotask(() => (request as { onerror?: () => void }).onerror?.());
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
});
