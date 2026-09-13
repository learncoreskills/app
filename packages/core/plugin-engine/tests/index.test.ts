import type { Competency } from "@learncoreskills/competency-model";
import { describe, expect, it } from "vitest";

import { createRegistry, isValidTier, type MasterySignal, type Plugin, type Question } from "../src/index.js";

const mentalAddition: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  level: 1,
  tierCount: 5,
  prerequisiteIds: [],
};

const competencies: Competency[] = [mentalAddition];

interface EchoQuestion extends Question {
  value: number;
}

/** Trivial no-op/echo plugin proving US1 (registration) without depending on 002's real plugin. */
const echoPlugin: Plugin<EchoQuestion, number> = {
  id: "echo",
  competencyIds: [mentalAddition.id],
  generateQuestion(tier, seed) {
    if (!isValidTier(mentalAddition, tier)) throw new Error("invalid tier");
    return { id: `echo-${tier}-${seed}`, value: seed };
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.value };
  },
};

/** A second, differently-shaped mock plugin, used only to prove MasterySignal shape identity. */
interface DoubleQuestion extends Question {
  target: number;
}

const doublePlugin: Plugin<DoubleQuestion, number> = {
  id: "double",
  competencyIds: [mentalAddition.id],
  generateQuestion(tier, seed) {
    if (!isValidTier(mentalAddition, tier)) throw new Error("invalid tier");
    return { id: `double-${tier}-${seed}`, target: seed * 2 };
  },
  validateAnswer(question, answer) {
    return { correct: answer === question.target };
  },
};

function toMasterySignal(
  competencyId: string,
  tier: number,
  question: Question,
  correct: boolean,
  timeMs: number,
): MasterySignal {
  return { competencyId, tier, correct, timeMs, timestamp: Date.now(), questionId: question.id };
}

describe("echo plugin registers and runs end-to-end (US1)", () => {
  it("registers via createRegistry and is retrievable with zero core changes", () => {
    const registry = createRegistry([echoPlugin], competencies);

    expect(registry.getPlugin("echo")).toBe(echoPlugin);
    expect(registry.getPluginsForCompetency(mentalAddition.id)).toEqual([echoPlugin]);
    expect(registry.all()).toEqual([echoPlugin]);
  });

  it("produces a MasterySignal with the identical shape regardless of which plugin produced it", () => {
    const echoQuestion = echoPlugin.generateQuestion(2, 42);
    const echoResult = echoPlugin.validateAnswer(echoQuestion, 42);
    const echoSignal = toMasterySignal(mentalAddition.id, 2, echoQuestion, echoResult.correct, 1200);

    const doubleQuestion = doublePlugin.generateQuestion(2, 42);
    const doubleResult = doublePlugin.validateAnswer(doubleQuestion, 84);
    const doubleSignal = toMasterySignal(mentalAddition.id, 2, doubleQuestion, doubleResult.correct, 900);

    const expectedKeys = ["competencyId", "tier", "correct", "timeMs", "timestamp", "questionId"].sort();
    expect(Object.keys(echoSignal).sort()).toEqual(expectedKeys);
    expect(Object.keys(doubleSignal).sort()).toEqual(expectedKeys);
    expect(echoSignal.correct).toBe(true);
    expect(doubleSignal.correct).toBe(true);
  });
});

describe("echo plugin determinism (US2)", () => {
  it("generateQuestion returns the same question for the same (tier, seed)", () => {
    const q1 = echoPlugin.generateQuestion(2, 42);
    const q2 = echoPlugin.generateQuestion(2, 42);
    expect(q1).toEqual(q2);
  });

  it("validateAnswer returns the same result for the same inputs", () => {
    const question = echoPlugin.generateQuestion(2, 42);
    const r1 = echoPlugin.validateAnswer(question, 42);
    const r2 = echoPlugin.validateAnswer(question, 42);
    expect(r1).toEqual(r2);
  });

  it("rejects a tier the trained competency doesn't define", () => {
    expect(() => echoPlugin.generateQuestion(6, 42)).toThrow("invalid tier");
  });
});
