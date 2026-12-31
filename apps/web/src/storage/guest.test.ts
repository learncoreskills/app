import "fake-indexeddb/auto";

import { getChildAnswers, recordAnswer } from "@learncoreskills/progress-store";
import { beforeEach, describe, expect, it } from "vitest";

import { GUEST_ID, adoptGuestProgress } from "./guest.js";
import { questKey } from "./quest.js";

beforeEach(() => window.localStorage.clear());

describe("adoptGuestProgress", () => {
  it("moves the guest's answers and quest to the child", async () => {
    window.localStorage.setItem(questKey(GUEST_ID), "{}");
    await recordAnswer({ childId: GUEST_ID, subjectId: "math", competencyId: "c", grade: 1, questionId: "q", correctAnswer: 1, submittedAnswer: 1, correct: true, timestamp: Date.now() });

    await adoptGuestProgress("kid");

    expect(window.localStorage.getItem(questKey("kid"))).toBe("{}");
    expect(window.localStorage.getItem(questKey(GUEST_ID))).toBeNull();
    expect(await getChildAnswers("kid")).toHaveLength(1);
    expect(await getChildAnswers(GUEST_ID)).toHaveLength(0);
  });
});
