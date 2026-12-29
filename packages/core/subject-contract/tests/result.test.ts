import { describe, expect, it } from "vitest";

import { gameItemToResultItem } from "../src/result.js";

const item = { competencyId: "math.x", correct: true, attempts: 1, hintsUsed: 0, questionId: "q1", correctAnswer: "4:35", submittedAnswer: "4:35", timeMs: 4200 };

describe("gameItemToResultItem (096 W3)", () => {
  it("keeps what the game reported", () => {
    expect(gameItemToResultItem(item)).toEqual({ competencyId: "math.x", questionId: "q1", correct: true, attempts: 1, help: "none", timeMs: 4200, correctAnswer: "4:35", submittedAnswer: "4:35" });
    expect(gameItemToResultItem({ ...item, hintsUsed: 2, misconception: "swapped-hands" })).toMatchObject({ correct: true, help: "hint", misconception: "swapped-hands" });
  });
  it("is right only on the first try", () => {
    expect(gameItemToResultItem({ ...item, attempts: 2 }).correct).toBe(false);
    expect(gameItemToResultItem({ ...item, correct: false }).correct).toBe(false);
  });
});
