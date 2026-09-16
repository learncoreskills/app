import { createChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SyllabusView } from "./SyllabusView.js";
import { appendMasterySignal } from "../storage/masterySignals.js";

function recordSignals(
  childId: string,
  competencyId: string,
  grade: number,
  count: number,
  correctCount: number,
): void {
  for (let i = 0; i < count; i++) {
    appendMasterySignal(childId, {
      competencyId,
      grade,
      correct: i < correctCount,
      timeMs: 1000,
      timestamp: i,
      questionId: `${competencyId}-${grade}-${i}`,
    });
  }
}

beforeEach(() => {
  window.localStorage.clear();
});

const navProps = {
  onPrevGrade: vi.fn(),
  onNextGrade: vi.fn(),
  hasPrevGrade: true,
  hasNextGrade: true,
};

describe("SyllabusView", () => {
  it("renders every competency for the given grade exactly once with the correct Passed/Not yet label (AS-1)", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    // math.addition.mental (targetGrade 1) mastered; math.multiplication.mental (targetGrade 1) not.
    recordSignals(child.id, "math.addition.mental", 1, 20, 18);
    recordSignals(child.id, "math.multiplication.mental", 1, 20, 4);

    render(
      <SyllabusView childId={child.id} grade={1} onSelectActivity={vi.fn()} {...navProps} />,
    );

    expect(screen.getByText("Addition", { selector: ".syllabus-entry-label" })).toBeInTheDocument();
    expect(
      screen.getByText("Multiplication", { selector: ".syllabus-entry-label" }),
    ).toBeInTheDocument();
    const additionRow = screen
      .getByText("Addition", { selector: ".syllabus-entry-label" })
      .closest(".syllabus-entry")!;
    const multiplicationRow = screen
      .getByText("Multiplication", { selector: ".syllabus-entry-label" })
      .closest(".syllabus-entry")!;
    expect(additionRow).toHaveTextContent("Passed");
    expect(multiplicationRow).toHaveTextContent("Not yet");
  });

  it("renders a never-practiced competency as 'Not yet' (AS-2)", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    render(
      <SyllabusView childId={child.id} grade={1} onSelectActivity={vi.fn()} {...navProps} />,
    );

    const additionRow = screen
      .getByText("Addition", { selector: ".syllabus-entry-label" })
      .closest(".syllabus-entry")!;
    expect(additionRow).toHaveTextContent("Not yet");
  });

  it("calls onSelectActivity with the clicked activity's exercise and the currently-displayed grade (FR-008)", async () => {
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
    await user.click(screen.getByRole("button", { name: /Addition/ }));

    expect(onSelectActivity).toHaveBeenCalledTimes(1);
    const [exercise, grade] = onSelectActivity.mock.calls[0]!;
    expect(exercise.key).toBe("addition");
    expect(grade).toBe(1);
  });

  it("renders a clearly-labeled empty state, not an error, for a grade with zero competencies", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    // Grade 2 currently has zero Mathematics competencies in curriculum.ts.
    render(
      <SyllabusView childId={child.id} grade={2} onSelectActivity={vi.fn()} {...navProps} />,
    );
    expect(screen.getByText("No competencies defined for this grade yet.")).toBeInTheDocument();
  });

  describe("grade navigation (024-syllabus-competency-score US2)", () => {
    it("disables 'Previous grade' when hasPrevGrade is false (AS-2)", () => {
      const child = createChildProfile(window.localStorage, "Alex");
      render(
        <SyllabusView
          childId={child.id}
          grade={1}
          onSelectActivity={vi.fn()}
          {...navProps}
          hasPrevGrade={false}
        />,
      );
      expect(screen.getByRole("button", { name: /Previous grade/ })).toBeDisabled();
      expect(screen.getByRole("button", { name: /Next grade/ })).toBeEnabled();
    });

    it("disables 'Next grade' when hasNextGrade is false (AS-3)", () => {
      const child = createChildProfile(window.localStorage, "Alex");
      render(
        <SyllabusView
          childId={child.id}
          grade={1}
          onSelectActivity={vi.fn()}
          {...navProps}
          hasNextGrade={false}
        />,
      );
      expect(screen.getByRole("button", { name: /Next grade/ })).toBeDisabled();
      expect(screen.getByRole("button", { name: /Previous grade/ })).toBeEnabled();
    });

    it("invokes onPrevGrade/onNextGrade when their enabled buttons are clicked", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      const onPrevGrade = vi.fn();
      const onNextGrade = vi.fn();
      const user = userEvent.setup();

      render(
        <SyllabusView
          childId={child.id}
          grade={1}
          onSelectActivity={vi.fn()}
          {...navProps}
          onPrevGrade={onPrevGrade}
          onNextGrade={onNextGrade}
        />,
      );
      await user.click(screen.getByRole("button", { name: /Previous grade/ }));
      await user.click(screen.getByRole("button", { name: /Next grade/ }));

      expect(onPrevGrade).toHaveBeenCalledTimes(1);
      expect(onNextGrade).toHaveBeenCalledTimes(1);
    });
  });
});
