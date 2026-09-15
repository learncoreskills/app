import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { GradePicker } from "./GradePicker.js";

describe("GradePicker", () => {
  it("offers all four operations as checkboxes", () => {
    render(<GradePicker onStart={vi.fn()} />);
    for (const label of ["Addition", "Subtraction", "Multiplication", "Division"]) {
      expect(screen.getByLabelText(new RegExp(label))).toBeInTheDocument();
    }
  });

  it("shows a Grade selector (1-5) only once an operation is checked", async () => {
    const user = userEvent.setup();
    render(<GradePicker onStart={vi.fn()} />);

    expect(screen.queryByLabelText("Grade")).not.toBeInTheDocument();

    await user.click(screen.getByLabelText(/Addition/));

    expect(screen.getByLabelText("Grade")).toBeInTheDocument();
    for (let grade = 1; grade <= 5; grade++) {
      expect(screen.getByRole("option", { name: `Grade ${grade}` })).toBeInTheDocument();
    }
  });

  it("disables Start session until at least one operation is checked", async () => {
    const user = userEvent.setup();
    render(<GradePicker onStart={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Start session" })).toBeDisabled();

    await user.click(screen.getByLabelText(/Addition/));
    expect(screen.getByRole("button", { name: "Start session" })).toBeEnabled();

    await user.click(screen.getByLabelText(/Addition/));
    expect(screen.getByRole("button", { name: "Start session" })).toBeDisabled();
  });

  it("calls onStart with a PracticeSessionSelection per checked operation, at its own chosen grade", async () => {
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<GradePicker onStart={onStart} />);

    await user.click(screen.getByLabelText(/Addition/));
    await user.click(screen.getByLabelText(/Subtraction/));
    const gradeSelects = screen.getAllByLabelText("Grade");
    await user.selectOptions(gradeSelects[0]!, "3");
    await user.selectOptions(gradeSelects[1]!, "2");

    await user.click(screen.getByRole("button", { name: "Start session" }));

    expect(onStart).toHaveBeenCalledWith([
      { exerciseKey: "addition", grade: 3 },
      { exerciseKey: "subtraction", grade: 2 },
    ]);
  });

  it("calls onStart with a single selection when only one operation is checked", async () => {
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<GradePicker onStart={onStart} />);

    await user.click(screen.getByLabelText(/Multiplication/));
    await user.click(screen.getByRole("button", { name: "Start session" }));

    expect(onStart).toHaveBeenCalledWith([{ exerciseKey: "multiplication", grade: 1 }]);
  });
});
