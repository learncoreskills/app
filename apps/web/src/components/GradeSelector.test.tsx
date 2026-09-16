import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { GradeSelector, type GradeSelectorProps } from "./GradeSelector.js";

/** `GradeSelector` calls `useTranslation()` (needs router `:lang` context). */
function renderSelector(props: GradeSelectorProps, lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/parent`]}>
      <Routes>
        <Route path="/:lang/*" element={<GradeSelector {...props} />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("GradeSelector", () => {
  it("renders all five grade options", () => {
    renderSelector({ currentGrade: null, onSelect: vi.fn() });
    for (const grade of ["G1", "G2", "G3", "G4", "G5"]) {
      expect(screen.getByRole("radio", { name: grade })).toBeInTheDocument();
    }
  });

  it('renders a "P" option for the baseline tier (017-baseline-mastery-tracking)', () => {
    renderSelector({ currentGrade: null, onSelect: vi.fn() });
    expect(screen.getByRole("radio", { name: "P" })).toBeInTheDocument();
  });

  it('selecting "P" calls onSelect with "P"', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    renderSelector({ currentGrade: null, onSelect });

    await user.click(screen.getByRole("radio", { name: "P" }));

    expect(onSelect).toHaveBeenCalledWith("P");
  });

  it('shows "P" as selected when currentGrade is "P"', () => {
    renderSelector({ currentGrade: "P", onSelect: vi.fn() });
    expect(screen.getByRole("radio", { name: "P" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "G1" })).toHaveAttribute("aria-checked", "false");
  });

  it("shows a prompt when no grade is set yet", () => {
    renderSelector({ currentGrade: null, onSelect: vi.fn() });
    expect(screen.getByText(/Set your child's current grade/)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "G1" })).toHaveAttribute("aria-checked", "false");
  });

  it("selecting a grade calls onSelect with the numeric grade", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    renderSelector({ currentGrade: null, onSelect });

    await user.click(screen.getByRole("radio", { name: "G3" }));

    expect(onSelect).toHaveBeenCalledWith(3);
  });

  it("shows the already-set grade as selected, and offers a change-grade affordance", () => {
    renderSelector({ currentGrade: 2, onSelect: vi.fn() });
    expect(screen.getByRole("radio", { name: "G2" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "G4" })).toHaveAttribute("aria-checked", "false");
    expect(screen.queryByText(/Set your child's current grade/)).not.toBeInTheDocument();
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the unset prompt, current-grade label, and aria-labels in French", () => {
      const { rerender } = renderSelector({ currentGrade: null, onSelect: vi.fn() }, "fr");

      expect(
        screen.getByText(
          "Indiquez le niveau scolaire actuel de votre enfant pour voir son graphique de progression :",
        ),
      ).toBeInTheDocument();
      expect(screen.getByRole("radiogroup", { name: "Niveau" })).toBeInTheDocument();

      rerender(
        <MemoryRouter initialEntries={["/fr/parent"]}>
          <Routes>
            <Route
              path="/:lang/*"
              element={<GradeSelector currentGrade={3} onSelect={vi.fn()} />}
            />
          </Routes>
        </MemoryRouter>,
      );

      expect(screen.getByText("Niveau actuel :")).toBeInTheDocument();
    });
  });
});
