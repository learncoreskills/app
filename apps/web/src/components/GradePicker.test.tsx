import { createChildProfile, setChildGrade } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GradePicker, type GradePickerProps } from "./GradePicker.js";
import { appendMasterySignal } from "../storage/masterySignals.js";

/** `GradePicker` calls `useTranslation()` (needs router `:lang` context). */
function renderPicker(props: GradePickerProps, lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/subjects/mathematics`]}>
      <Routes>
        <Route path="/:lang/*" element={<GradePicker {...props} />} />
      </Routes>
    </MemoryRouter>,
  );
}

// GradePicker's label textContent is "<icon> <label>" (the icon span is aria-hidden for sighted
// users but testing-library's getByLabelText still matches raw label textContent, icon included)
// — exact strings here, rather than a partial regex, since several new baseline labels contain
// "Addition"/"Subtraction" as a substring (e.g. "Concrete Addition & Subtraction").
const ADDITION_LABEL = "➕ Addition";
const SUBTRACTION_LABEL = "➖ Subtraction";
const MULTIPLICATION_LABEL = "✖️ Multiplication";
const SHAPE_RECOGNITION_LABEL = "🔺 Shape Recognition";

function recordStrongSession(childId: string, competencyId: string, grade: number): void {
  for (let i = 0; i < 20; i++) {
    appendMasterySignal(childId, {
      competencyId,
      grade,
      correct: i < 18,
      timeMs: 1000,
      timestamp: i,
      questionId: `${competencyId}-${grade}-${i}`,
    });
  }
}

function recordWeakSession(childId: string, competencyId: string, grade: number): void {
  for (let i = 0; i < 20; i++) {
    appendMasterySignal(childId, {
      competencyId,
      grade,
      correct: i < 4,
      timeMs: 1000,
      timestamp: i,
      questionId: `${competencyId}-${grade}-${i}`,
    });
  }
}

beforeEach(() => {
  window.localStorage.clear();
});

/** Opens the collapsed activity list — a real user must do this before any checkbox is reachable. */
async function openActivityList(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.click(screen.getByText("Choose activities to practice"));
}

describe("GradePicker", () => {
  it("collapses the activity list behind a disclosure by default", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    renderPicker({ childId: child.id, onStart: vi.fn() });
    expect(screen.getByText("Choose activities to practice")).toBeInTheDocument();
    expect(screen.getByText("Choose activities to practice").closest("details")).not.toHaveAttribute(
      "open",
    );
  });

  it("offers all four operations as checkboxes once opened", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderPicker({ childId: child.id, onStart: vi.fn() });
    await openActivityList(user);
    for (const label of [ADDITION_LABEL, SUBTRACTION_LABEL, MULTIPLICATION_LABEL, "➗ Division"]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it("offers all six baseline modules as checkboxes (017-baseline-mastery-tracking)", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderPicker({ childId: child.id, onStart: vi.fn() });
    await openActivityList(user);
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

  it("offers all eight number-sense modules as checkboxes (020-number-sense-g1-g5)", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderPicker({ childId: child.id, onStart: vi.fn() });
    await openActivityList(user);
    for (const label of [
      "🔢 Counting & Number Range",
      "➡️ Skip Counting",
      "🔀 Odd & Even",
      "🥇 Ordinal Numbers",
      "🌡️ Negative Numbers",
      "🧮 Primes & Factors",
      "⬜ Square Numbers",
      "🏛️ Roman Numerals",
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it("resolves a never-attempted number-sense topic to the child's school grade, same as any other topic (020-number-sense-g1-g5)", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    setChildGrade(window.localStorage, child.id, 3);
    const user = userEvent.setup();
    const onStart = vi.fn();
    renderPicker({ childId: child.id, onStart: onStart });
    await openActivityList(user);
    await user.click(screen.getByLabelText("🔢 Counting & Number Range"));
    await user.click(screen.getByRole("button", { name: /Start session/ }));
    expect(onStart).toHaveBeenCalledWith([
      { exerciseKey: "number-sense-counting-range", grade: 3 },
    ]);
  });

  it("offers all four place-value modules as checkboxes (021-place-value-g1-g5)", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderPicker({ childId: child.id, onStart: vi.fn() });
    await openActivityList(user);
    for (const label of [
      "🔟 Place Value Understanding",
      "➕ Add/Subtract Powers of Ten",
      "🔵 Rounding",
      "✖️ Multiply/Divide by Powers of Ten",
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it("resolves a never-attempted place-value topic to the child's school grade (021-place-value-g1-g5)", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    setChildGrade(window.localStorage, child.id, 4);
    const user = userEvent.setup();
    const onStart = vi.fn();
    renderPicker({ childId: child.id, onStart: onStart });
    await openActivityList(user);
    await user.click(screen.getByLabelText("🔵 Rounding"));
    await user.click(screen.getByRole("button", { name: /Start session/ }));
    expect(onStart).toHaveBeenCalledWith([{ exerciseKey: "place-value-rounding", grade: 4 }]);
  });

  it("shows how many activities are selected once the list is collapsed again", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderPicker({ childId: child.id, onStart: vi.fn() });
    await openActivityList(user);

    await user.click(screen.getByLabelText(ADDITION_LABEL));
    await user.click(screen.getByLabelText(MULTIPLICATION_LABEL));

    expect(screen.getByText("2 activities selected")).toBeInTheDocument();
  });

  it("shows no grade/level control of any kind, even once a topic is checked (spec.md SC-007)", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderPicker({ childId: child.id, onStart: vi.fn() });

    expect(screen.queryByLabelText(/grade/i)).not.toBeInTheDocument();

    await openActivityList(user);
    await user.click(screen.getByLabelText(ADDITION_LABEL));

    expect(screen.queryByLabelText(/grade/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  it("disables Start session until at least one topic is checked", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderPicker({ childId: child.id, onStart: vi.fn() });

    expect(screen.getByRole("button", { name: "Start session" })).toBeDisabled();

    await openActivityList(user);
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
    renderPicker({ childId: child.id, onStart: onStart });

    await openActivityList(user);
    await user.click(screen.getByLabelText(MULTIPLICATION_LABEL));
    await user.click(screen.getByRole("button", { name: "Start session" }));

    expect(onStart).toHaveBeenCalledWith([{ exerciseKey: "multiplication", grade: 4 }]);
  });

  it("resolves a never-attempted topic to grade 1 when no school grade has been set yet (spec.md FR-005 edge case)", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const onStart = vi.fn();
    const user = userEvent.setup();
    renderPicker({ childId: child.id, onStart: onStart });

    await openActivityList(user);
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
    renderPicker({ childId: child.id, onStart: onStart });

    await openActivityList(user);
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
    renderPicker({ childId: child.id, onStart: onStart });

    await openActivityList(user);
    await user.click(screen.getByLabelText(SHAPE_RECOGNITION_LABEL));
    await user.click(screen.getByRole("button", { name: "Start session" }));

    expect(onStart).toHaveBeenCalledWith([
      { exerciseKey: "baseline-shape-recognition", grade: "P" },
    ]);
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the heading, disclosure summary, and start-session button in French", () => {
      const child = createChildProfile(window.localStorage, "Alex");
      renderPicker({ childId: child.id, onStart: vi.fn() }, "fr");

      expect(screen.getByText("Séance de pratique")).toBeInTheDocument();
      expect(screen.getByText("Choisir des activités à pratiquer")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Démarrer la séance" })).toBeInTheDocument();
    });

    it("shows the selected-count summary in French, with correct singular/plural agreement", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderPicker({ childId: child.id, onStart: vi.fn() }, "fr");

      await user.click(screen.getByText("Choisir des activités à pratiquer"));
      await user.click(screen.getByLabelText(ADDITION_LABEL));

      expect(screen.getByText("1 activité sélectionnée")).toBeInTheDocument();

      await user.click(screen.getByLabelText(MULTIPLICATION_LABEL));

      expect(screen.getByText("2 activités sélectionnées")).toBeInTheDocument();
    });
  });
});
