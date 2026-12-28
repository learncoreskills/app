import { gameItemToResultItem, type ActivityResultItem, type GameItem } from "@learncoreskills/subject-contract";
import { describe, expect, it } from "vitest";

import { itemToMasterySignal, scoreRound, starsForRound } from "../src/round.js";

const item = (over: Partial<ActivityResultItem> = {}): ActivityResultItem => ({
  competencyId: "math.x", questionId: "q", correct: true, attempts: 1, help: "none", timeMs: 900, correctAnswer: 4, submittedAnswer: 4, ...over,
});
const fromGame = (over: Partial<GameItem> = {}): ActivityResultItem =>
  gameItemToResultItem({ competencyId: "math.x", questionId: "q", correct: true, attempts: 1, hintsUsed: 0, timeMs: 900, correctAnswer: "4", submittedAnswer: "4", ...over });
const context = { activityKey: "a", grade: 2, timestamp: 5 };
const worth = (items: ActivityResultItem[]) => {
  const { correct, total, helped } = scoreRound(items);
  return { stars: starsForRound(correct, total, helped), progress: items.filter((i) => itemToMasterySignal(i, context).correct).length };
};

describe("one rule for every activity (096 W3)", () => {
  it.each([
    ["all right", 10, false, { stars: 3, progress: 10 }],
    ["eight right", 8, false, { stars: 3, progress: 8 }],
    ["five right", 5, false, { stars: 2, progress: 5 }],
    ["none right", 0, false, { stars: 1, progress: 0 }],
    ["all right, one with help", 10, true, { stars: 2, progress: 9 }],
  ])("%s is worth the same in a question activity and in a game", (_name, right, help, expected) => {
    const questions = Array.from({ length: 10 }, (_, i) => item({ correct: i < right, help: help && i === 0 ? "power" : "none" }));
    const game = Array.from({ length: 10 }, (_, i) => fromGame({ correct: i < right, hintsUsed: help && i === 0 ? 1 : 0 }));
    expect(worth(questions)).toEqual(expected);
    expect(worth(game)).toEqual(expected);
  });

  it("does not count a second try as right", () => {
    expect(worth([fromGame({ attempts: 2 })])).toEqual({ stars: 1, progress: 0 });
  });

  it("counts questions of the round that were never answered as not right", () => {
    expect(scoreRound([item(), item()], 20)).toEqual({ correct: 2, total: 20, helped: false });
    expect(scoreRound([])).toEqual({ correct: 0, total: 0, helped: false });
    expect(starsForRound(0, 0)).toBe(1);
  });

  it("saves tries, help and the kind of mistake only when there is something to say", () => {
    expect(itemToMasterySignal(item(), context)).toEqual({
      competencyId: "math.x", grade: 2, correct: true, timeMs: 900, timestamp: 5, questionId: "q", endReason: "correct", correctAnswer: 4, submittedAnswer: 4, activityKey: "a",
    });
    expect(itemToMasterySignal(fromGame({ correct: false, attempts: 3, hintsUsed: 2, misconception: "swapped-hands" }), context)).toMatchObject({
      correct: false, endReason: "wrong-answer", attempts: 3, help: "hint", misconception: "swapped-hands",
    });
    expect(itemToMasterySignal(item({ correct: false, submittedAnswer: "" }), { ...context, timedOut: true })).toMatchObject({ endReason: "timeout", correct: false });
  });
});
