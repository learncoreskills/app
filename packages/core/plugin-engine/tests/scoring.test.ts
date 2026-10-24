import { describe, expect, it } from "vitest";

import { scoreAnswer } from "../src/scoring.js";
import type { Plugin, Question } from "../src/types.js";

interface Q extends Question {
  n: number;
}

const plugin: Plugin<Q, number> = {
  id: "demo",
  competencyIds: ["K.NUM.1"],
  generateQuestion: (_grade, seed) => ({ id: `q${seed.toString()}`, n: seed }),
  validateAnswer: (q, a) => ({ correct: a === q.n }),
};

const ctx = { competencyId: "K.NUM.1", grade: 1, timeMs: 1200, timestamp: 99, correctAnswer: 3, activityKey: "demo" };

describe("scoreAnswer (F9 scoring interface)", () => {
  it("reports a correct answer as a mastery signal", () => {
    const signal = scoreAnswer(plugin, plugin.generateQuestion(1, 3), 3, ctx);
    expect(signal).toEqual({
      competencyId: "K.NUM.1",
      grade: 1,
      correct: true,
      timeMs: 1200,
      timestamp: 99,
      questionId: "q3",
      endReason: "correct",
      correctAnswer: 3,
      submittedAnswer: 3,
      activityKey: "demo",
    });
  });

  it("reports a wrong answer and keeps what was submitted", () => {
    const signal = scoreAnswer(plugin, plugin.generateQuestion(1, 3), 4, ctx);
    expect(signal.correct).toBe(false);
    expect(signal.endReason).toBe("wrong-answer");
    expect(signal.submittedAnswer).toBe(4);
  });

  it("counts a timeout as not correct without asking the plugin", () => {
    const signal = scoreAnswer(plugin, plugin.generateQuestion(1, 3), 3, { ...ctx, timedOut: true });
    expect(signal.correct).toBe(false);
    expect(signal.endReason).toBe("timeout");
    expect(signal.submittedAnswer).toBe("");
  });

  it("omits activityKey when none is given and rejects a competency the plugin does not train", () => {
    const rest = { competencyId: ctx.competencyId, grade: 1, timeMs: 1, timestamp: 2, correctAnswer: 3 };
    expect("activityKey" in scoreAnswer(plugin, plugin.generateQuestion(1, 3), 3, rest)).toBe(false);
    expect(() => scoreAnswer(plugin, plugin.generateQuestion(1, 3), 3, { ...ctx, competencyId: "X" })).toThrow(/does not train/);
  });

  it("is deterministic and has no side effects", () => {
    const q = plugin.generateQuestion(1, 5);
    expect(scoreAnswer(plugin, q, 5, ctx)).toEqual(scoreAnswer(plugin, q, 5, ctx));
  });
});
