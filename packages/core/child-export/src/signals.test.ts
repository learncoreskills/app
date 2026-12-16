import type { AnsweredQuestionEntry } from "@learncoreskills/progress-store";
import { describe, expect, it } from "vitest";

import { buildPracticeSummary, PRACTICE_SUMMARY_KIND, type SignalItem } from "./signals.js";

const day = (d: number) => new Date(2026, 10, d, 12).getTime();

function answer(overrides: Partial<AnsweredQuestionEntry> = {}): AnsweredQuestionEntry {
  return {
    id: "secret-child:math:1:q",
    childId: "secret-child",
    subjectId: "math",
    competencyId: "math.add",
    grade: 2,
    questionId: "add-2-7",
    correctAnswer: 7,
    submittedAnswer: 7,
    correct: true,
    timestamp: day(1),
    timeTakenMs: 1000,
    activityKey: "addition",
    ...overrides,
  };
}

const item: SignalItem & { at: number } = { itemId: "add-2-99", seed: 99, level: "2", activityId: "add", competencyId: "math.add", at: day(3) };

describe("buildPracticeSummary", () => {
  it("aggregates per skill: accuracy, timeouts, median time and abandoned items", () => {
    const summary = buildPracticeSummary({
      pseudonym: "p-1",
      answers: [
        answer(),
        answer({ correct: false, submittedAnswer: 3, timeTakenMs: 3000, timestamp: day(2) }),
        answer({ correct: false, submittedAnswer: "", timeTakenMs: 30000, timestamp: day(2) }),
      ],
      confusing: [item],
      abandoned: [item],
      now: day(11),
      activityIdFor: (key) => (key === "addition" ? "add" : undefined),
    });
    expect(summary.kind).toBe(PRACTICE_SUMMARY_KIND);
    expect(summary.skills).toEqual([
      { subjectId: "math", competencyId: "math.add", level: "2", activityId: "add", attempts: 3, correct: 1, accuracy: 0.33, timedOut: 1, medianMs: 2000, abandoned: 1 },
    ]);
    expect(summary.retention).toEqual({ activeDays: 2, daysSinceFirst: 10, daysFirstToLast: 1 });
    expect(summary.exportedOn).toBe("2026-11-11");
  });

  it("carries no child identifier and no tap time", () => {
    const summary = buildPracticeSummary({ pseudonym: "p-1", answers: [answer()], confusing: [item], abandoned: [], now: day(1) });
    const text = JSON.stringify(summary);
    expect(text).not.toContain("secret-child");
    expect(text).not.toContain("timestamp");
    expect(summary.confusing).toEqual([{ itemId: "add-2-99", seed: 99, level: "2", activityId: "add", competencyId: "math.add" }]);
  });

  it("handles no history, an abandoned-only skill and answers without an activity or time", () => {
    const empty = buildPracticeSummary({ pseudonym: "p", answers: [], confusing: [], abandoned: [item], now: day(1) });
    expect(empty.retention).toEqual({ activeDays: 0, daysSinceFirst: null, daysFirstToLast: null });
    expect(empty.skills).toEqual([
      { subjectId: "", competencyId: "math.add", level: "2", activityId: "add", attempts: 0, correct: 0, accuracy: null, timedOut: 0, medianMs: null, abandoned: 1 },
    ]);

    const bare = answer();
    delete bare.activityKey;
    delete bare.timeTakenMs;
    const summary = buildPracticeSummary({ pseudonym: "p", answers: [bare], confusing: [], abandoned: [], now: day(1) });
    expect(summary.skills[0]).toMatchObject({ activityId: "default", medianMs: null });
  });

  it("takes the middle value of an odd number of times", () => {
    const summary = buildPracticeSummary({
      pseudonym: "p",
      answers: [answer({ timeTakenMs: 9000 }), answer({ timeTakenMs: 1000 }), answer({ timeTakenMs: 4000 })],
      confusing: [],
      abandoned: [],
      now: day(1),
    });
    expect(summary.skills[0]!.medianMs).toBe(4000);
  });
});
