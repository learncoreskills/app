import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { generateMentalMathSheet } from "../domain/mentalMath/mentalMathSheet.js";
import { MentalMathSheetPage } from "./MentalMathSheetPage.js";

function renderPage(path = "/en/mathematics/mental-math") {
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
    renderPage("/fr/mathematics/mental-math");
    expect(screen.getByRole("button", { name: "Imprimer" })).toBeInTheDocument();
  });
});
