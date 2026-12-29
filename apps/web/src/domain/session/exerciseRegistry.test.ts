import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Competency } from "@learncoreskills/competency-model";
import type { SubjectModule } from "@learncoreskills/subject-contract";

import { exercises, getExerciseByKey, type ExerciseDefinition } from "./exerciseRegistry.js";
import { resetSubjectLoaderForTests, seedSubjectForTests } from "./subjectLoader.js";

/** A small hand-built fake mathematics module (029-independent-deployment) — this file tests the
 *  framework's own loader-wiring mechanism (exerciseRegistry.ts's live view over whatever subject
 *  is loaded), not mathematics' actual exercise content, which subjects/mathematics/tests/
 *  exerciseDefinitions.test.ts now owns and tests directly against the real 22 packages. */
const fakeCompetency: Competency = {
  id: "math.fake.competency",
  nameKey: "competency.fake.name",
  descriptionKey: "competency.fake.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 5,
  prerequisiteIds: [],
};

const fakeExercise: ExerciseDefinition = {
  key: "fake-exercise",
  label: "Fake Exercise",
  icon: "🧪",
  pluginId: "fake-plugin",
  competency: fakeCompetency,
  competencies: [fakeCompetency],
  createSession: (grade) => ({
    grade,
    questions: [
      {
        raw: { id: "fake-plugin-1", grade },
        id: "fake-plugin-1",
        grade,
        presentation: { kind: "equation", equation: "1 + 1" },
        correctAnswer: 2,
      },
    ],
  }),
  createMasterySignal: (raw, correct, timeMs, timestamp, submittedAnswer, endReason) => ({
    competencyId: fakeCompetency.id,
    grade: (raw as { grade: number }).grade,
    correct,
    timeMs,
    timestamp,
    questionId: (raw as { id: string }).id,
    correctAnswer: 2,
    submittedAnswer,
    ...(endReason && { endReason }),
  }),
};

function seedFakeMathModule(): void {
  const mod: SubjectModule & { exercises: ExerciseDefinition[] } = {
    subjectId: "math",
    competencies: [fakeCompetency],
    plugins: [],
    exercises: [fakeExercise],
    register: () => {},
  };
  seedSubjectForTests("math", mod);
}

describe("exerciseRegistry (loader-backed live view)", () => {
  beforeEach(() => {
    resetSubjectLoaderForTests();
  });

  afterEach(() => {
    resetSubjectLoaderForTests();
  });

  it("exercises is empty before any subject has loaded", () => {
    expect(exercises).toEqual([]);
  });

  it("getExerciseByKey throws for an unknown key before any subject has loaded", () => {
    expect(() => getExerciseByKey("fake-exercise")).toThrow();
  });

  it("exercises reflects the loaded subject's own exercises once seeded", () => {
    seedFakeMathModule();
    expect(exercises).toHaveLength(1);
    expect(exercises[0]?.key).toBe("fake-exercise");
  });

  it("getExerciseByKey resolves a loaded subject's exercise by key", () => {
    seedFakeMathModule();
    const exercise = getExerciseByKey("fake-exercise");
    expect(exercise.label).toBe("Fake Exercise");
  });

  it("getExerciseByKey still throws for an unknown key once a subject is loaded", () => {
    seedFakeMathModule();
    expect(() => getExerciseByKey("not-a-real-exercise")).toThrow();
  });
});
