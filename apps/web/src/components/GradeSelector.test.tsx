import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { GradeSelector } from "./GradeSelector.js";

describe("GradeSelector", () => {
  it("renders all five grade options", () => {
    render(<GradeSelector currentGrade={null} onSelect={vi.fn()} />);
    for (const grade of ["G1", "G2", "G3", "G4", "G5"]) {
      expect(screen.getByRole("radio", { name: grade })).toBeInTheDocument();
    }
  });

  it('renders a "P" option for the baseline tier (017-baseline-mastery-tracking)', () => {
    render(<GradeSelector currentGrade={null} onSelect={vi.fn()} />);
    expect(screen.getByRole("radio", { name: "P" })).toBeInTheDocument();
  });

  it('selecting "P" calls onSelect with "P"', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<GradeSelector currentGrade={null} onSelect={onSelect} />);

    await user.click(screen.getByRole("radio", { name: "P" }));

    expect(onSelect).toHaveBeenCalledWith("P");
  });

  it('shows "P" as selected when currentGrade is "P"', () => {
    render(<GradeSelector currentGrade="P" onSelect={vi.fn()} />);
    expect(screen.getByRole("radio", { name: "P" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "G1" })).toHaveAttribute("aria-checked", "false");
  });

  it("shows a prompt when no grade is set yet", () => {
    render(<GradeSelector currentGrade={null} onSelect={vi.fn()} />);
    expect(screen.getByText(/Set your child's current grade/)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "G1" })).toHaveAttribute("aria-checked", "false");
  });

  it("selecting a grade calls onSelect with the numeric grade", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<GradeSelector currentGrade={null} onSelect={onSelect} />);

    await user.click(screen.getByRole("radio", { name: "G3" }));

    expect(onSelect).toHaveBeenCalledWith(3);
  });

  it("shows the already-set grade as selected, and offers a change-grade affordance", () => {
    render(<GradeSelector currentGrade={2} onSelect={vi.fn()} />);
    expect(screen.getByRole("radio", { name: "G2" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "G4" })).toHaveAttribute("aria-checked", "false");
    expect(screen.queryByText(/Set your child's current grade/)).not.toBeInTheDocument();
  });
});
