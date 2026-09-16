import type { Competency } from "@learncoreskills/competency-model";
import { createChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const sharedCompetency: Competency = {
  id: "test.shared.competency",
  nameKey: "test.shared.competency.name",
  descriptionKey: "test.shared.competency.description",
  subjectId: "mathematics",
  targetGrade: 1,
  gradeCount: 1,
  prerequisiteIds: [],
};

const fakeExerciseA = {
  key: "fake-exercise-a",
  label: "Fake Activity A",
  icon: "🅰️",
  pluginId: "fake-plugin-a",
  competency: sharedCompetency,
  competencies: [sharedCompetency],
  createSession: vi.fn(),
  createMasterySignal: vi.fn(),
};

const fakeExerciseB = {
  key: "fake-exercise-b",
  label: "Fake Activity B",
  icon: "🅱️",
  pluginId: "fake-plugin-b",
  competency: sharedCompetency,
  competencies: [sharedCompetency],
  createSession: vi.fn(),
  createMasterySignal: vi.fn(),
};

vi.mock("../exercises.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../exercises.js")>();
  return {
    ...actual,
    exercises: [fakeExerciseA, fakeExerciseB],
  };
});

vi.mock("../curriculum.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../curriculum.js")>();
  return {
    ...actual,
    allCompetencies: [sharedCompetency],
  };
});

const { SyllabusView } = await import("./SyllabusView.js");

const navProps = {
  onPrevGrade: vi.fn(),
  onNextGrade: vi.fn(),
  hasPrevGrade: true,
  hasNextGrade: true,
};

describe("SyllabusView (competency with more than one matching activity)", () => {
  it("shows every matching activity as its own chip plus a Random chip, and Random invokes one of them", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const onSelectActivity = vi.fn();
    const user = userEvent.setup();

    render(
      <SyllabusView
        childId={child.id}
        grade={1}
        onSelectActivity={onSelectActivity}
        {...navProps}
      />,
    );

    expect(screen.getByRole("button", { name: /Fake Activity A/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Fake Activity B/ })).toBeInTheDocument();
    const randomButton = screen.getByRole("button", { name: /Random/ });
    expect(randomButton).toBeInTheDocument();

    await user.click(randomButton);

    expect(onSelectActivity).toHaveBeenCalledTimes(1);
    const [exercise, grade] = onSelectActivity.mock.calls[0]!;
    expect(["fake-exercise-a", "fake-exercise-b"]).toContain(exercise.key);
    expect(grade).toBe(1);
  });
});
