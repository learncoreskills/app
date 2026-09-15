import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { GradePicker } from "./GradePicker.js";

// GradePicker's label textContent is "<icon> <label>" (the icon span is aria-hidden for sighted
// users but testing-library's getByLabelText still matches raw label textContent, icon included)
// — exact strings here, rather than a partial regex, since several new baseline labels contain
// "Addition"/"Subtraction" as a substring (e.g. "Concrete Addition & Subtraction").
const ADDITION_LABEL = "➕ Addition";
const SUBTRACTION_LABEL = "➖ Subtraction";
const MULTIPLICATION_LABEL = "✖️ Multiplication";
const SHAPE_RECOGNITION_LABEL = "🔺 Shape Recognition";

describe("GradePicker", () => {
  it("offers all four operations as checkboxes", () => {
    render(<GradePicker onStart={vi.fn()} />);
    for (const label of [ADDITION_LABEL, SUBTRACTION_LABEL, MULTIPLICATION_LABEL, "➗ Division"]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it("offers all six baseline modules as checkboxes (017-baseline-mastery-tracking)", () => {
    render(<GradePicker onStart={vi.fn()} />);
    for (const label of [
      "🔢 Counting & Quantities",
      "🍎 Concrete Addition & Subtraction",
      "⚖️ Direct Comparison",
      "📅 Calendar & Time Basics",
      SHAPE_RECOGNITION_LABEL,
      "📍 Positional Language",
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it("shows a Grade selector (1-5) only once an operation is checked", async () => {
    const user = userEvent.setup();
    render(<GradePicker onStart={vi.fn()} />);

    expect(screen.queryByLabelText("Grade")).not.toBeInTheDocument();

    await user.click(screen.getByLabelText(ADDITION_LABEL));

    expect(screen.getByLabelText("Grade")).toBeInTheDocument();
    for (let grade = 1; grade <= 5; grade++) {
      expect(screen.getByRole("option", { name: `Grade ${grade}` })).toBeInTheDocument();
    }
  });

  it("shows a single-option Grade selector for a gradeCount:1 baseline module", async () => {
    const user = userEvent.setup();
    render(<GradePicker onStart={vi.fn()} />);

    await user.click(screen.getByLabelText(SHAPE_RECOGNITION_LABEL));

    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent("Grade 1");
  });

  it("disables Start session until at least one operation is checked", async () => {
    const user = userEvent.setup();
    render(<GradePicker onStart={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Start session" })).toBeDisabled();

    await user.click(screen.getByLabelText(ADDITION_LABEL));
    expect(screen.getByRole("button", { name: "Start session" })).toBeEnabled();

    await user.click(screen.getByLabelText(ADDITION_LABEL));
    expect(screen.getByRole("button", { name: "Start session" })).toBeDisabled();
  });

  it("calls onStart with a PracticeSessionSelection per checked operation, at its own chosen grade", async () => {
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<GradePicker onStart={onStart} />);

    await user.click(screen.getByLabelText(ADDITION_LABEL));
    await user.click(screen.getByLabelText(SUBTRACTION_LABEL));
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

    await user.click(screen.getByLabelText(MULTIPLICATION_LABEL));
    await user.click(screen.getByRole("button", { name: "Start session" }));

    expect(onStart).toHaveBeenCalledWith([{ exerciseKey: "multiplication", grade: 1 }]);
  });

  it("calls onStart with grade 1 for a checked baseline module", async () => {
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<GradePicker onStart={onStart} />);

    await user.click(screen.getByLabelText(SHAPE_RECOGNITION_LABEL));
    await user.click(screen.getByRole("button", { name: "Start session" }));

    expect(onStart).toHaveBeenCalledWith([
      { exerciseKey: "baseline-shape-recognition", grade: 1 },
    ]);
  });
});
