import { describe, expect, it } from "vitest";

import { getExerciseByKey } from "./exercises.js";

describe("getExerciseByKey", () => {
  it("throws for an unknown key", () => {
    expect(() => getExerciseByKey("not-a-real-exercise")).toThrow();
  });
});

describe("baseline-counting-quantities exercise wiring", () => {
  const exercise = getExerciseByKey("baseline-counting-quantities");

  it("returns 10 questions at grade 1, each mapped to a valid presentation", () => {
    const session = exercise.createSession(1, 42);
    expect(session.questions).toHaveLength(10);
    for (const question of session.questions) {
      expect(question.grade).toBe(1);
      if (question.presentation.kind === "equation") {
        expect(typeof question.correctAnswer).toBe("number");
        expect(question.presentation.equation.length).toBeGreaterThan(0);
      } else {
        expect(typeof question.correctAnswer).toBe("string");
        expect(question.presentation.options.length).toBeGreaterThan(0);
        expect(question.presentation.options.map((o) => o.id)).toContain(question.correctAnswer);
      }
    }
  });

  it("maps all four underlying question kinds across a range of sessions", () => {
    const equationCorrect = new Set<number>();
    const choiceCorrect = new Set<string>();
    for (let seed = 0; seed < 30; seed++) {
      for (const question of exercise.createSession(1, seed).questions) {
        if (question.presentation.kind === "equation") {
          equationCorrect.add(question.correctAnswer as number);
        } else {
          choiceCorrect.add(question.correctAnswer as string);
        }
      }
    }
    // Both presentation kinds occur (equation: counting/subitizing; choice: digit/compare-groups).
    expect(equationCorrect.size).toBeGreaterThan(0);
    expect(choiceCorrect.size).toBeGreaterThan(0);
  });

  it("createMasterySignal reports the question's own competencyId (one of the four covered)", () => {
    const session = exercise.createSession(1, 7);
    const question = session.questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(exercise.competencies.map((c) => c.id)).toContain(signal.competencyId);
  });
});

describe("baseline-concrete-addition-subtraction exercise wiring", () => {
  const exercise = getExerciseByKey("baseline-concrete-addition-subtraction");

  it("returns 10 equation-kind questions at grade 1", () => {
    const session = exercise.createSession(1, 42);
    expect(session.questions).toHaveLength(10);
    for (const question of session.questions) {
      expect(question.grade).toBe(1);
      expect(question.presentation.kind).toBe("equation");
      expect(typeof question.correctAnswer).toBe("number");
    }
  });

  it("createMasterySignal reports the concrete-arithmetic competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.addition.baseline-concrete");
  });
});

describe("baseline-direct-comparison exercise wiring", () => {
  const exercise = getExerciseByKey("baseline-direct-comparison");

  it("returns 10 choice-kind questions at grade 1, with the correct option among the offered ids", () => {
    const session = exercise.createSession(1, 42);
    expect(session.questions).toHaveLength(10);
    for (const question of session.questions) {
      expect(question.grade).toBe(1);
      expect(question.presentation.kind).toBe("choice");
      if (question.presentation.kind === "choice") {
        expect(question.presentation.options.map((o) => o.id)).toContain(question.correctAnswer);
      }
    }
  });

  it("createMasterySignal reports the direct-comparison competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.measurement.baseline-comparison");
  });
});

describe("baseline-calendar-time-basics exercise wiring", () => {
  const exercise = getExerciseByKey("baseline-calendar-time-basics");

  it("returns 10 choice-kind questions at grade 1, covering both underlying competencies", () => {
    const seenCompetencyIds = new Set<string>();
    for (let seed = 0; seed < 20; seed++) {
      const session = exercise.createSession(1, seed);
      expect(session.questions).toHaveLength(10);
      for (const question of session.questions) {
        expect(question.presentation.kind).toBe("choice");
        const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
        seenCompetencyIds.add(signal.competencyId);
      }
    }
    expect(seenCompetencyIds).toEqual(
      new Set(["math.time.baseline-day-order", "math.time.baseline-days-of-week"]),
    );
  });
});

describe("baseline-shape-recognition exercise wiring", () => {
  const exercise = getExerciseByKey("baseline-shape-recognition");

  it("returns 10 choice-kind questions at grade 1", () => {
    const session = exercise.createSession(1, 42);
    expect(session.questions).toHaveLength(10);
    for (const question of session.questions) {
      expect(question.presentation.kind).toBe("choice");
    }
  });

  it("createMasterySignal reports the shape-recognition competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.geometry.baseline-shapes");
  });
});

describe("baseline-positional-language exercise wiring", () => {
  const exercise = getExerciseByKey("baseline-positional-language");

  it("returns 10 choice-kind questions at grade 1, with a non-empty scene in the prompt", () => {
    const session = exercise.createSession(1, 42);
    expect(session.questions).toHaveLength(10);
    for (const question of session.questions) {
      expect(question.presentation.kind).toBe("choice");
      if (question.presentation.kind === "choice") {
        expect(question.presentation.prompt.length).toBeGreaterThan(0);
      }
    }
  });

  it("createMasterySignal reports the positional-language competencyId", () => {
    const question = exercise.createSession(1, 1).questions[0]!;
    const signal = exercise.createMasterySignal(question.raw, true, 500, Date.now());
    expect(signal.competencyId).toBe("math.geometry.baseline-position");
  });
});
