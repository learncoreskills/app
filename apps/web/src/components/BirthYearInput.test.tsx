import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { birthYearForGrade } from "../testBirthYear.js";
import { BirthYearInput, type BirthYearInputProps } from "./BirthYearInput.js";

function renderInput(props: BirthYearInputProps, lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/`]}>
      <Routes>
        <Route path="/:lang/*" element={<BirthYearInput {...props} />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("BirthYearInput", () => {
  it("prompts for a birth year while no grade is known", () => {
    renderInput({ currentGrade: null, birthYear: null, onSave: vi.fn() });
    expect(screen.getByText(/Enter your child's year of birth/)).toBeInTheDocument();
  });

  it("shows the derived grade once known", () => {
    renderInput({ currentGrade: 2, birthYear: birthYearForGrade(2), onSave: vi.fn() });
    expect(screen.getByText("Current grade: G2")).toBeInTheDocument();
    expect(screen.getByLabelText("Year of birth")).toHaveValue(String(birthYearForGrade(2)));
  });

  it("prompts for a birth year when only a legacy grade is known", () => {
    renderInput({ currentGrade: 3, birthYear: null, onSave: vi.fn() });
    expect(screen.getByText("Current grade: G3")).toBeInTheDocument();
    expect(screen.getByText(/keep their grade up to date/)).toBeInTheDocument();
  });

  it("shows the legacy prompt in French", () => {
    renderInput({ currentGrade: 3, birthYear: null, onSave: vi.fn() }, "fr");
    expect(screen.getByText(/reste à jour/)).toBeInTheDocument();
  });

  it("does not show the legacy prompt once a birth year is set", () => {
    renderInput({ currentGrade: 2, birthYear: birthYearForGrade(2), onSave: vi.fn() });
    expect(screen.queryByText(/keep their grade up to date/)).not.toBeInTheDocument();
  });

  it("calls onSave with the entered year", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderInput({ currentGrade: null, birthYear: null, onSave });

    await user.type(screen.getByLabelText("Year of birth"), String(birthYearForGrade(2)));
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(onSave).toHaveBeenCalledWith(birthYearForGrade(2));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each([
    ["not a number", "abc"],
    ["empty", ""],
    ["in the future", String(new Date().getFullYear() + 1)],
    ["more than 20 years back", String(new Date().getFullYear() - 21)],
    ["not a whole year", "2019.5"],
  ])("rejects a year that is %s with a message and does not save", async (_label, text) => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderInput({ currentGrade: null, birthYear: null, onSave });

    if (text !== "") await user.type(screen.getByLabelText("Year of birth"), text);
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("renders in French", () => {
    renderInput({ currentGrade: null, birthYear: null, onSave: vi.fn() }, "fr");
    expect(screen.getByLabelText("Année de naissance")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enregistrer" })).toBeInTheDocument();
  });
});
