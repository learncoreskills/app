import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { resetSubjectLoaderForTests } from "./subjectLoader.js";
import {
  fakeAdditionExercise,
  fakeMultiplicationExercise,
  seedFakeMathSubject,
} from "./test-fixtures/fakeMathSubject.js";
import { composeMixedSession, type PracticeSessionSelection } from "./mixedSession.js";

describe("composeMixedSession", () => {
  beforeEach(() => {
    resetSubjectLoaderForTests();
    seedFakeMathSubject();
  });

  afterEach(() => {
    resetSubjectLoaderForTests();
  });

  it("throws when given zero selections", () => {
    expect(() => composeMixedSession([], 1)).toThrow();
  });

  it("throws when given a duplicate exerciseKey", () => {
    expect(() =>
      composeMixedSession(
        [
          { exerciseKey: "addition", grade: 1 },
          { exerciseKey: "addition", grade: 2 },
        ],
        1,
      ),
    ).toThrow();
  });

  it.each([2, 3, 4])(
    "returns exactly 10 questions total across %i checked operations, each represented",
    (count) => {
      const allSelections: PracticeSessionSelection[] = [
        { exerciseKey: "addition", grade: 1 },
        { exerciseKey: "subtraction", grade: 2 },
        { exerciseKey: "multiplication", grade: 3 },
        { exerciseKey: "division", grade: 1 },
      ];
      const selections = allSelections.slice(0, count);

      const session = composeMixedSession(selections, 42);

      expect(session.questions).toHaveLength(10);
      for (const selection of selections) {
        const exercise = selection.exerciseKey;
        const present = session.questions.some((q) => {
          const raw = q.raw as { id: string };
          return raw.id.startsWith(`mental-${exercise}-`);
        });
        expect(present).toBe(true);
      }
    },
  );

  it("is deterministic: the same (selections, seed) always returns a deep-equal result", () => {
    const selections: PracticeSessionSelection[] = [
      { exerciseKey: "addition", grade: 2 },
      { exerciseKey: "subtraction", grade: 1 },
    ];
    const a = composeMixedSession(selections, 99);
    const b = composeMixedSession(selections, 99);
    expect(a).toEqual(b);
  });

  it("does not always produce a rigid contiguous block per operation", () => {
    const selections: PracticeSessionSelection[] = [
      { exerciseKey: "addition", grade: 1 },
      { exerciseKey: "subtraction", grade: 1 },
    ];

    let sawInterleaved = false;
    for (let seed = 0; seed < 50; seed++) {
      const session = composeMixedSession(selections, seed);
      const operationSequence = session.questions.map((q) => (q.raw as { id: string }).id.split("-")[1]);
      // "Blocked" would look like [addition,addition,...,subtraction,subtraction,...] — i.e. all
      // same-operation runs. If any seed produces more than 2 runs, it's not blocked.
      let runs = 1;
      for (let i = 1; i < operationSequence.length; i++) {
        if (operationSequence[i] !== operationSequence[i - 1]) runs++;
      }
      if (runs > 2) {
        sawInterleaved = true;
        break;
      }
    }
    expect(sawInterleaved).toBe(true);
  });

  it("with exactly one selection, is behaviorally identical to that exercise's own createSession", () => {
    const direct = fakeMultiplicationExercise.createSession(3, 42);
    const mixed = composeMixedSession([{ exerciseKey: "multiplication", grade: 3 }], 42);

    expect(mixed.questions.map((q) => q.raw)).toEqual(direct.questions.map((q) => q.raw));
  });

  it("with exactly one selection (addition), also matches createSession directly", () => {
    const direct = fakeAdditionExercise.createSession(2, 7);
    const mixed = composeMixedSession([{ exerciseKey: "addition", grade: 2 }], 7);

    expect(mixed.questions.map((q) => q.raw)).toEqual(direct.questions.map((q) => q.raw));
  });
});
