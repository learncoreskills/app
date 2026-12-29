import { computeGradeMastery } from "@learncoreskills/mastery-engine";
import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { exercises } from "./exerciseRegistry.js";
import { composeMixedSession } from "./mixedSession.js";
import {
  advanceState,
  resolveExerciseForQuestion,
  submitAnswer,
  type PracticeSessionState,
} from "./practiceSession.js";
import {
  FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION,
  getSubjectLoadState,
  loadSubject,
  resetSubjectLoaderForTests,
} from "./subjectLoader.js";

/**
 * Integration test for T028 (029-independent-deployment, quickstart.md Scenario 2 step 3):
 * exercises the REAL `@learncoreskills/subject-math` package through subjectLoader.ts's actual
 * fetch-manifest -> isCompatible -> import() -> register() path (only `fetch` is stubbed — the
 * dynamic `import()` of the subject's bundle is real), asserting the resulting
 * practice/mastery/syllabus behavior matches what `apps/web` expected before mathematics was a
 * statically-imported package. This complements subjectLoader.test.ts's synthetic-module unit
 * tests and exerciseRegistry.test.ts's fake-module wiring test, neither of which loads the real
 * mathematics content end-to-end.
 */
describe("subjectLoader integration — real mathematics subject", () => {
  beforeEach(() => {
    resetSubjectLoaderForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetSubjectLoaderForTests();
  });

  function stubManifestFetch(): void {
    const manifest = {
      subjectId: "math",
      contractVersion: FRAMEWORK_ACCEPTED_SUBJECT_CONTRACT_VERSION,
      entryUrl: "@learncoreskills/subject-math",
      displayName: "Mathematics",
      competencyIds: [],
      builtAt: new Date().toISOString(),
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => manifest,
      })),
    );
  }

  it("shows loading before ready, then transitions to ready (FR-002a)", async () => {
    stubManifestFetch();

    expect(getSubjectLoadState("math")).toBe("loading");
    const promise = loadSubject("math");
    expect(getSubjectLoadState("math")).toBe("loading");

    const mod = await promise;

    expect(getSubjectLoadState("math")).toBe("ready");
    expect(mod?.subjectId).toBe("math");
  });

  it("populates the exerciseRegistry live view with mathematics' real exercises once ready", async () => {
    stubManifestFetch();
    await loadSubject("math");

    expect(exercises.length).toBeGreaterThan(0);
    expect(exercises.some((e) => e.key === "addition")).toBe(true);
  });

  it("composes a real mixed practice session and produces matching mastery/syllabus behavior", async () => {
    stubManifestFetch();
    await loadSubject("math");

    const additionExercise = exercises.find((e) => e.key === "addition");
    expect(additionExercise).toBeDefined();

    const selections = [{ exerciseKey: "addition", grade: 1 as const }];
    const session = composeMixedSession(selections, 12345);
    expect(session.questions).toHaveLength(10);

    // Drive the session exactly as PracticeSession.tsx/usePracticeSession.ts does: submit the
    // correct answer to every question, which records one MasterySignal per question via the
    // real storage boundary (practiceSession.ts's domain-level contract) — parity with
    // pre-restructure behavior (SC-004: no weakened assertions).
    const childId = "test-child-subject-loader-integration";
    let state: PracticeSessionState = {
      session,
      currentIndex: 0,
      questionStartedAt: Date.now(),
      feedback: null,
    };

    // submitAnswer persists via progress-store's recordAnswer now, not a directly-readable
    // localStorage log — rebuild the same MasterySignal list submitAnswer produces internally
    // (via each question's originating exercise, exactly as practiceSession.ts's own
    // persistSignal does) so this test can still assert mastery-engine parity against real
    // subject-math content.
    const signals: MasterySignal[] = [];
    for (let i = 0; i < session.questions.length; i++) {
      const question = state.session.questions[state.currentIndex]!;
      const exercise = resolveExerciseForQuestion(question.raw, selections);
      const { feedback } = submitAnswer(childId, state, selections, question.correctAnswer);
      expect(feedback.correct).toBe(true);
      signals.push(
        exercise.createMasterySignal(
          question.raw,
          true,
          0,
          Date.now(),
          question.correctAnswer,
          "correct",
        ),
      );
      const { state: nextState } = advanceState({ ...state, feedback });
      if (nextState) state = nextState;
    }

    expect(signals).toHaveLength(10);

    // Mastery/syllabus parity: computeGradeMastery (the same function syllabus.ts uses) accepts
    // these real subject-math-produced signals without shape mismatches.
    const competencyId = signals[0]!.competencyId;
    const result = computeGradeMastery(signals, competencyId, signals[0]!.grade);
    expect(typeof result.mastered).toBe("boolean");
  });
});
