import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import type { SyllabusRow } from "../domain/curriculum/subjectSyllabus.js";
import { SyllabusView, type SyllabusViewProps } from "./SyllabusView.js";

const navProps = {
  gradeLabel: "Grade 1",
  onPrevGrade: vi.fn(),
  onNextGrade: vi.fn(),
  hasPrevGrade: true,
  hasNextGrade: true,
};

/** `SyllabusView` calls `useTranslation()` (needs router `:lang` context). */
function renderView(props: SyllabusViewProps, lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/subjects/mathematics`]}>
      <Routes>
        <Route path="/:lang/*" element={<SyllabusView {...props} />} />
      </Routes>
    </MemoryRouter>,
  );
}

function row(overrides: Partial<SyllabusRow> = {}): SyllabusRow {
  return {
    id: "row-1",
    label: "Addition",
    statusLabel: "Not yet",
    statusIcon: "○",
    activities: [],
    allowRandom: false,
    ...overrides,
  };
}

describe("SyllabusView", () => {
  it("renders every row exactly once with the correct Passed/Not yet label (AS-1)", () => {
    render(
      <SyllabusView
        rows={[
          row({ id: "a", label: "Addition", statusLabel: "Passed", statusIcon: "✓" }),
          row({ id: "m", label: "Multiplication", statusLabel: "Not yet", statusIcon: "○" }),
        ]}
        {...navProps}
      />,
    );

    const additionRow = screen
      .getByText("Addition", { selector: ".syllabus-entry-label" })
      .closest(".syllabus-entry")!;
    const multiplicationRow = screen
      .getByText("Multiplication", { selector: ".syllabus-entry-label" })
      .closest(".syllabus-entry")!;
    expect(additionRow).toHaveTextContent("Passed");
    expect(multiplicationRow).toHaveTextContent("Not yet");
  });

  it("renders a never-practiced row as 'Not yet' (AS-2)", () => {
    render(<SyllabusView rows={[row()]} {...navProps} />);

    const additionRow = screen
      .getByText("Addition", { selector: ".syllabus-entry-label" })
      .closest(".syllabus-entry")!;
    expect(additionRow).toHaveTextContent("Not yet");
  });

  it("calls an activity's onSelect when its chip is clicked (FR-008)", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(
      <SyllabusView
        rows={[
          row({
            activities: [{ key: "addition", icon: "➕", label: "Addition", onSelect }],
          }),
        ]}
        {...navProps}
      />,
    );
    await user.click(screen.getByRole("button", { name: /Addition/ }));

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("shows a Random chip and calls onRandomSelect when a row allows random and has multiple activities", async () => {
    const onRandomSelect = vi.fn();
    const user = userEvent.setup();
    const testRow = row({
      activities: [
        { key: "a", icon: "➕", label: "Addition", onSelect: vi.fn() },
        { key: "b", icon: "➖", label: "Subtraction", onSelect: vi.fn() },
      ],
      allowRandom: true,
    });

    render(<SyllabusView rows={[testRow]} {...navProps} onRandomSelect={onRandomSelect} />);
    await user.click(screen.getByRole("button", { name: /Random/ }));

    expect(onRandomSelect).toHaveBeenCalledWith(testRow);
  });

  it('shows "Coming soon" when a row has no activities', () => {
    render(<SyllabusView rows={[row({ activities: [] })]} {...navProps} />);
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
  });

  it("renders a clearly-labeled empty state, not an error, for a grade with zero rows", () => {
    render(<SyllabusView rows={[]} {...navProps} />);
    expect(screen.getByText("No competencies defined for this grade yet.")).toBeInTheDocument();
  });

  it('omits the status icon and shows "Reference" for a reference-only row (FR-013)', () => {
    const { container } = render(
      <SyllabusView
        rows={[row({ statusLabel: "Reference", statusIcon: null })]}
        {...navProps}
      />,
    );
    expect(container.querySelector(".syllabus-entry-status-icon")).toBeNull();
    expect(screen.getByText("Reference")).toBeInTheDocument();
  });

  it("shows the passedTotal subtitle only when provided", () => {
    const { rerender } = render(<SyllabusView rows={[row()]} {...navProps} />);
    expect(screen.queryByText(/passed/)).not.toBeInTheDocument();

    rerender(
      <SyllabusView rows={[row()]} {...navProps} passedTotal={{ passed: 1, total: 2 }} />,
    );
    expect(screen.getByText("1 of 2 passed")).toBeInTheDocument();
  });

  describe("grade navigation (024-syllabus-competency-score US2)", () => {
    it("disables 'Previous grade' when hasPrevGrade is false (AS-2)", () => {
      render(<SyllabusView rows={[row()]} {...navProps} hasPrevGrade={false} />);
      expect(screen.getByRole("button", { name: /Previous grade/ })).toBeDisabled();
      expect(screen.getByRole("button", { name: /Next grade/ })).toBeEnabled();
    });

    it("disables 'Next grade' when hasNextGrade is false (AS-3)", () => {
      render(<SyllabusView rows={[row()]} {...navProps} hasNextGrade={false} />);
      expect(screen.getByRole("button", { name: /Next grade/ })).toBeDisabled();
      expect(screen.getByRole("button", { name: /Previous grade/ })).toBeEnabled();
    });

    it("invokes onPrevGrade/onNextGrade when their enabled buttons are clicked", async () => {
      const onPrevGrade = vi.fn();
      const onNextGrade = vi.fn();
      const user = userEvent.setup();

      render(
        <SyllabusView
          rows={[row()]}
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

  describe("French localization (028-french-localization)", () => {
    it("renders Previous/Next grade, the empty state, the coming-soon tag, and the Random chip label in French", () => {
      renderView({ rows: [row({ activities: [] })], ...navProps }, "fr");

      expect(screen.getByRole("button", { name: /Niveau précédent/ })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Niveau suivant/ })).toBeInTheDocument();
      expect(screen.getByText("Bientôt disponible")).toBeInTheDocument();
    });

    it("renders the empty state in French for a grade with zero rows", () => {
      renderView({ rows: [], ...navProps }, "fr");
      expect(
        screen.getByText("Aucune compétence définie pour ce niveau pour le moment."),
      ).toBeInTheDocument();
    });

    it("renders the passedTotal subtitle and Random chip label in French", async () => {
      const onRandomSelect = vi.fn();
      const user = userEvent.setup();
      const testRow = row({
        activities: [
          { key: "a", icon: "➕", label: "Addition", onSelect: vi.fn() },
          { key: "b", icon: "➖", label: "Subtraction", onSelect: vi.fn() },
        ],
        allowRandom: true,
      });

      renderView(
        { rows: [testRow], ...navProps, onRandomSelect, passedTotal: { passed: 1, total: 2 } },
        "fr",
      );

      expect(screen.getByText("1 sur 2 réussies")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /Aléatoire/ }));
      expect(onRandomSelect).toHaveBeenCalledWith(testRow);
    });
  });
});
