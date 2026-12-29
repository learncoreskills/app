import fs from "node:fs";
import path from "node:path";

import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { generateMentalMathSheet } from "../domain/mentalMath/mentalMathSheet.js";
import { MentalMathSheetPage } from "./MentalMathSheetPage.js";

function renderRouted(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/:lang/mathematics/math-sheet/:level?" element={<MentalMathSheetPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderPage(path = "/en/mathematics/math-sheet") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <MentalMathSheetPage />
    </MemoryRouter>,
  );
}

describe("MentalMathSheetPage", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shows 100 exercises and 100 answers", () => {
    const { container } = renderPage();
    const grids = container.querySelectorAll(".mental-math-grid");
    expect(grids).toHaveLength(2);
    expect(grids[0]!.children).toHaveLength(100);
    expect(grids[1]!.children).toHaveLength(100);
    expect(screen.getByRole("heading", { name: "Answers" })).toBeInTheDocument();
  });

  it("defaults the seed to today's date; same day reloads the same sheet", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 9, 20, 9, 30));
      const first = renderPage();
      const text = first.container.querySelector(".mental-math-grid")!.textContent;
      const expected = generateMentalMathSheet("2026-10-20").map((e) => `${e.expression} = _______`).join("");
      expect(text).toBe(expected);
      first.unmount();
      vi.setSystemTime(new Date(2026, 9, 20, 18, 0));
      const second = renderPage();
      expect(second.container.querySelector(".mental-math-grid")!.textContent).toBe(text);
      second.unmount();
      vi.setSystemTime(new Date(2026, 9, 21, 9, 0));
      const third = renderPage();
      expect(third.container.querySelector(".mental-math-grid")!.textContent).not.toBe(text);
    } finally {
      vi.useRealTimers();
    }
  });

  it("New sheet changes the exercises", () => {
    const { container } = renderPage();
    const before = container.querySelector(".mental-math-grid")!.textContent;
    fireEvent.click(screen.getByRole("button", { name: "New sheet" }));
    expect(container.querySelector(".mental-math-grid")!.textContent).not.toBe(before);
  });

  it("Print calls window.print", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Print" }));
    expect(print).toHaveBeenCalled();
  });

  it("renders French labels", () => {
    renderPage("/fr/mathematics/math-sheet");
    expect(screen.getByRole("button", { name: "Imprimer" })).toBeInTheDocument();
  });

  it("picks the grade from a combo box instead of a row of buttons", () => {
    renderRouted("/en/mathematics/math-sheet/6");
    const select = screen.getByRole("combobox", { name: "Levels" }) as HTMLSelectElement;
    expect(select.value).toBe("6");
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(["K", "1", "2", "3", "4", "5", "6"]);
    fireEvent.change(select, { target: { value: "2" } });
    expect(screen.getByText("Worksheet (grade 2)")).toBeInTheDocument();
  });

  it("titles the sheet with just the grade, in French too", () => {
    renderRouted("/fr/mathematics/math-sheet/6");
    expect(screen.getByText("Feuille de calcul (niveau 6)")).toBeInTheDocument();
    expect(screen.queryByText(/relatifs/)).not.toBeInTheDocument();
  });

  it("prints with a zero page margin so the browser adds no date or URL header and footer", () => {
    const css = fs.readFileSync(path.join(__dirname, "MentalMathSheetPage.css"), "utf8");
    expect(css).toMatch(/@page\s*\{[^}]*margin:\s*0\s*;/);
  });
});
