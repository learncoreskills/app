import type { Competency } from "@learncoreskills/competency-model";
import type { SubjectModule } from "@learncoreskills/subject-contract";

import type { ExerciseDefinition, NormalizedSession } from "../exerciseRegistry.js";
import { seedSubjectForTests } from "../subjectLoader.js";

/**
 * A small, deterministic fake mathematics module for tests that exercise the framework's own
 * session-composition logic (mixedSession.ts, practiceSession.ts) without depending on
 * subjects/mathematics' real content (029-independent-deployment: that parity coverage lives in
 * subjects/mathematics/tests/ instead — see exerciseRegistry.test.ts's own comment). Mirrors the
 * shape of the four mental-arithmetic exercises closely enough (same key names, same
 * `${pluginId}-${n}` question-id convention) that tests written against "addition"/"subtraction"/
 * "multiplication"/"division" keep working unchanged.
 */
function makeFakeExercise(key: string, pluginId: string, competencyId: string): ExerciseDefinition {
  const competency: Competency = {
    id: competencyId,
    nameKey: `competency.${competencyId}.name`,
    descriptionKey: `competency.${competencyId}.description`,
    subjectId: "mathematics",
    targetGrade: 1,
    gradeCount: 5,
    prerequisiteIds: [],
  };

  return {
    key,
    label: key,
    icon: "🧪",
    pluginId,
    competency,
    competencies: [competency],
    createSession(grade, seed): NormalizedSession {
      // Deterministic: same (grade, seed) always returns the same 10 questions, distinguishable
      // per exercise via the `${pluginId}-` id prefix (mixedSession.ts / its tests rely on this).
      const questions = Array.from({ length: 10 }, (_, i) => {
        const value = ((seed + i) % 10) + 1;
        return {
          raw: { id: `${pluginId}-${seed}-${i}`, grade, value },
          id: `${pluginId}-${seed}-${i}`,
          grade,
          presentation: { kind: "equation" as const, equation: `${value} + 1` },
          correctAnswer: value + 1,
        };
      });
      return { grade, questions };
    },
    createMasterySignal: (raw, correct, timeMs, timestamp, submittedAnswer, endReason) => ({
      competencyId,
      grade: (raw as { grade: number }).grade,
      correct,
      timeMs,
      timestamp,
      questionId: (raw as { id: string }).id,
      correctAnswer: (raw as { value: number }).value + 1,
      submittedAnswer,
      ...(endReason && { endReason }),
    }),
  };
}

export const fakeAdditionExercise = makeFakeExercise("addition", "mental-addition", "math.addition.mental");
export const fakeSubtractionExercise = makeFakeExercise(
  "subtraction",
  "mental-subtraction",
  "math.subtraction.mental",
);
export const fakeMultiplicationExercise = makeFakeExercise(
  "multiplication",
  "mental-multiplication",
  "math.multiplication.mental",
);
export const fakeDivisionExercise = makeFakeExercise("division", "mental-division", "math.division.mental");

export const fakeMathExercises: ExerciseDefinition[] = [
  fakeAdditionExercise,
  fakeSubtractionExercise,
  fakeMultiplicationExercise,
  fakeDivisionExercise,
];

/** Seeds subjectLoader.ts with a fake "math" subject exposing `fakeMathExercises`, so
 *  exerciseRegistry.ts's live view resolves them — call in a `beforeEach` (paired with
 *  `resetSubjectLoaderForTests()`). */
export function seedFakeMathSubject(): void {
  const mod: SubjectModule & { exercises: ExerciseDefinition[] } = {
    subjectId: "math",
    competencies: fakeMathExercises.map((e) => e.competency),
    plugins: [],
    exercises: fakeMathExercises,
    register: () => {},
  };
  seedSubjectForTests("math", mod);
}
