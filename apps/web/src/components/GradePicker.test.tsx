import { createChildProfile, setChildGrade } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GradePicker } from "./GradePicker.js";
import { appendMasterySignal } from "../storage/masterySignals.js";

// GradePicker's label textContent is "<icon> <label>" (the icon span is aria-hidden for sighted
// users but testing-library's getByLabelText still matches raw label textContent, icon included)
// — exact strings here, rather than a partial regex, since several new baseline labels contain
// "Addition"/"Subtraction" as a substring (e.g. "Concrete Addition & Subtraction").
const ADDITION_LABEL = "➕ Addition";
const SUBTRACTION_LABEL = "➖ Subtraction";
const MULTIPLICATION_LABEL = "✖️ Multiplication";
const SHAPE_RECOGNITION_LABEL = "🔺 Shape Recognition";

function recordStrongSession(childId: string, competencyId: string, grade: number): void {
  for (let i = 0; i < 10; i++) {
    appendMasterySignal(childId, {
      competencyId,
      grade,
      correct: i < 9,
      timeMs: 1000,
      timestamp: i,
      questionId: `${competencyId}-${grade}-${i}`,
    });
  }
}

function recordWeakSession(childId: string, competencyId: string, grade: number): void {
  for (let i = 0; i < 10; i++) {
    appendMasterySignal(childId, {
      competencyId,
      grade,
      correct: i < 2,
      timeMs: 1000,
      timestamp: i,
      questionId: `${competencyId}-${grade}-${i}`,
    });
  }
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("GradePicker", () => {
  it("offers all four operations as checkboxes", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    render(<GradePicker childId={child.id} onStart={vi.fn()} />);
    for (const label of [ADDITION_LABEL, SUBTRACTION_LABEL, MULTIPLICATION_LABEL, "➗ Division"]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it("offers all six baseline modules as checkboxes (017-baseline-mastery-tracking)", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    render(<GradePicker childId={child.id} onStart={vi.fn()} />);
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

  it("shows no grade/level control of any kind, even once a topic is checked (spec.md SC-007)", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    render(<GradePicker childId={child.id} onStart={vi.fn()} />);

    expect(screen.queryByLabelText(/grade/i)).not.toBeInTheDocument();

    await user.click(screen.getByLabelText(ADDITION_LABEL));

    expect(screen.queryByLabelText(/grade/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  it("disables Start session until at least one topic is checked", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    render(<GradePicker childId={child.id} onStart={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Start session" })).toBeDisabled();

    await user.click(screen.getByLabelText(ADDITION_LABEL));
    expect(screen.getByRole("button", { name: "Start session" })).toBeEnabled();

    await user.click(screen.getByLabelText(ADDITION_LABEL));
    expect(screen.getByRole("button", { name: "Start session" })).toBeDisabled();
  });

  it("resolves a never-attempted topic to the child's school grade (spec.md FR-005)", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    setChildGrade(window.localStorage, child.id, 4);
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<GradePicker childId={child.id} onStart={onStart} />);

    await user.click(screen.getByLabelText(MULTIPLICATION_LABEL));
    await user.click(screen.getByRole("button", { name: "Start session" }));

    expect(onStart).toHaveBeenCalledWith([{ exerciseKey: "multiplication", grade: 4 }]);
  });

  it("resolves a never-attempted topic to grade 1 when no school grade has been set yet (spec.md FR-005 edge case)", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<GradePicker childId={child.id} onStart={onStart} />);

    await user.click(screen.getByLabelText(MULTIPLICATION_LABEL));
    await user.click(screen.getByRole("button", { name: "Start session" }));

    expect(onStart).toHaveBeenCalledWith([{ exerciseKey: "multiplication", grade: 1 }]);
  });

  it("resolves each checked topic's own derived grade independently in a mixed session (spec.md User Story 2 AS-5)", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    setChildGrade(window.localStorage, child.id, 2);
    recordStrongSession(child.id, "math.addition.mental", 2);
    recordWeakSession(child.id, "math.multiplication.mental", 2);

    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<GradePicker childId={child.id} onStart={onStart} />);

    await user.click(screen.getByLabelText(ADDITION_LABEL));
    await user.click(screen.getByLabelText(MULTIPLICATION_LABEL));
    await user.click(screen.getByRole("button", { name: "Start session" }));

    expect(onStart).toHaveBeenCalledWith([
      { exerciseKey: "addition", grade: 3 },
      { exerciseKey: "multiplication", grade: 1 },
    ]);
  });

  it("calls onStart with grade P for a checked baseline module", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<GradePicker childId={child.id} onStart={onStart} />);

    await user.click(screen.getByLabelText(SHAPE_RECOGNITION_LABEL));
    await user.click(screen.getByRole("button", { name: "Start session" }));

    expect(onStart).toHaveBeenCalledWith([
      { exerciseKey: "baseline-shape-recognition", grade: "P" },
    ]);
  });
});
