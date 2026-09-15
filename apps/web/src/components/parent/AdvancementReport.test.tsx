import { createChildProfile, listChildProfiles, setChildGrade } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { appendMasterySignal } from "../../storage/masterySignals.js";
import { AdvancementReport } from "./AdvancementReport.js";

function recordSignals(childId: string, count = 5): void {
  for (let i = 0; i < count; i++) {
    appendMasterySignal(childId, {
      competencyId: "math.addition.mental",
      grade: 1,
      correct: true,
      timeMs: 1000,
      timestamp: Date.now(),
      questionId: `q${i}`,
    });
  }
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("AdvancementReport", () => {
  it("shows a no-progress-yet state for a child with no recorded signals", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    render(<AdvancementReport childId={child.id} />);

    expect(screen.getByText(/No progress yet/)).toBeInTheDocument();
  });

  it("shows real per-competency mastery for a child with recorded signals", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    recordSignals(child.id);

    render(<AdvancementReport childId={child.id} />);

    expect(screen.queryByText(/No progress yet/)).not.toBeInTheDocument();
    expect(screen.getByText(/Mental addition mastery/)).toBeInTheDocument();
  });

  it("shows the grade prompt for a child with signals but no current grade set (FR-002)", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    recordSignals(child.id);

    render(<AdvancementReport childId={child.id} />);

    expect(screen.getByText(/Set your child's current grade/)).toBeInTheDocument();
  });

  it("setting a grade removes the prompt and persists the value", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    recordSignals(child.id);
    const user = userEvent.setup();

    render(<AdvancementReport childId={child.id} />);
    await user.click(screen.getByRole("radio", { name: "G2" }));

    expect(screen.queryByText(/Set your child's current grade/)).not.toBeInTheDocument();
    expect(listChildProfiles(window.localStorage).find((c) => c.id === child.id)?.currentGrade).toBe(2);
  });

  it("shows a previously-set grade as selected on a fresh mount (survives a reload)", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    recordSignals(child.id);
    setChildGrade(window.localStorage, child.id, 3);

    render(<AdvancementReport childId={child.id} />);

    expect(screen.queryByText(/Set your child's current grade/)).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "G3" })).toHaveAttribute("aria-checked", "true");
  });

  it("does not render the mathematics radar until a grade is set", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    recordSignals(child.id);

    render(<AdvancementReport childId={child.id} />);

    expect(screen.queryByRole("heading", { name: "Mathematics" })).not.toBeInTheDocument();
  });

  it("renders the mathematics radar with the correct area once a grade is set, and updates when the grade changes", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    // mentalAdditionCompetency has 5 grades; recordSignals only exercises grade 1, so overall
    // competency mastery averages that grade's 100% against four untouched grades' 0% -> 20%.
    recordSignals(child.id, 10);
    setChildGrade(window.localStorage, child.id, 1);
    const user = userEvent.setup();

    render(<AdvancementReport childId={child.id} />);

    expect(screen.getByRole("heading", { name: "Mathematics" })).toBeInTheDocument();
    expect(screen.getByText("Addition: 20% (target 100%)")).toBeInTheDocument();
    expect(screen.getByText(/Fractions: not yet applicable at this grade/)).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "G2" }));

    // math.addition.mental has target grade 1, so at grade 2 it's no longer applicable.
    expect(screen.getByText(/Addition: not yet applicable at this grade/)).toBeInTheDocument();
  });

  it("renders the whole-child radar with exactly one real (mathematics) axis, per FR-007/FR-008", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    // recordSignals only exercises the addition competency -> its area is 20% (see above). At
    // grade 1, math.subtraction.mental/math.multiplication.mental/math.division.mental
    // (014-mental-subtraction-multiplication-division-exercise) are also tracked areas now, each
    // at 0% (no signals recorded for them), so the overall mathematics average across all four
    // tracked areas is (20 + 0 + 0 + 0) / 4 = 5%.
    recordSignals(child.id, 10);
    setChildGrade(window.localStorage, child.id, 1);

    render(<AdvancementReport childId={child.id} />);

    expect(screen.getByRole("heading", { name: "Whole-child skill map" })).toBeInTheDocument();
    expect(screen.getByText("Mathematics: 5% (target 100%)")).toBeInTheDocument();
    expect(screen.getByText("Science: not tracked yet")).toBeInTheDocument();
    expect(screen.getByText("Music: not tracked yet")).toBeInTheDocument();

    // No non-mathematics domain shows a fabricated percentage anywhere in the document.
    expect(screen.queryByText(/^Science.*\d+%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Music.*\d+%/)).not.toBeInTheDocument();
  });
});
