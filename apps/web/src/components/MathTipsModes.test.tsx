import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { mathTipsKey } from "../storage/mathTipsProgress.js";
import { MathTipsDrillPage } from "./MathTipsDrillPage.js";
import { MathTipsLessonPage } from "./MathTipsLessonPage.js";
import { MathTipsListPage } from "./MathTipsListPage.js";
import { MathTipsSheetPage } from "./MathTipsSheetPage.js";

vi.mock("../hooks/useProfiles.js", () => ({
  useProfiles: () => ({ activeChildId: "kid1" }),
}));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/:lang/mathematics/math-tips" element={<MathTipsListPage />} />
        <Route path="/:lang/mathematics/math-tips/:lesson" element={<MathTipsLessonPage />} />
        <Route path="/:lang/mathematics/math-tips/:lesson/drill" element={<MathTipsDrillPage />} />
        <Route path="/:lang/mathematics/math-tips/:lesson/sheet" element={<MathTipsSheetPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("MathTipsSheetPage", () => {
  it("prints a 100-question sheet with tip and an answers page, even for a locked lesson", () => {
    const { container } = renderAt("/en/mathematics/math-tips/doubles/sheet");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/^Worksheet — /);
    expect(container.querySelectorAll(".mental-math-grid")).toHaveLength(2);
    expect(container.querySelectorAll(".mental-math-grid")[0]!.children).toHaveLength(100);
    expect(container.querySelectorAll(".mental-math-grid")[1]!.children).toHaveLength(100);
    expect(screen.getByText("Answers")).toBeTruthy();
    expect(screen.getByText("Tip:")).toBeTruthy();
  });

  it("prints in French", () => {
    renderAt("/fr/mathematics/math-tips/doubles/sheet");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/^Feuille — /);
    expect(screen.getByText("Réponses")).toBeTruthy();
  });

  it("calls print and draws a new sheet", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => undefined);
    const { container } = renderAt("/en/mathematics/math-tips/add-9/sheet");
    const before = container.querySelector(".mental-math-grid")!.textContent;
    fireEvent.click(screen.getByRole("button", { name: "Print" }));
    expect(print).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "New sheet" }));
    expect(container.querySelector(".mental-math-grid")!.textContent).not.toBe(before);
  });

  it("review sheet lists techniques covered and names the technique on the answers page", () => {
    const { container } = renderAt("/en/mathematics/math-tips/review-1/sheet");
    expect(screen.getByText("Techniques covered:")).toBeTruthy();
    const answers = container.querySelectorAll(".mental-math-grid")[1]!;
    expect(answers.children[0]!.textContent).toMatch(/\(.+\)$/);
  });

  it("redirects an unknown lesson to the list", () => {
    renderAt("/en/mathematics/math-tips/nope/sheet");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Mental math tips");
  });
});

describe("MathTipsDrillPage", () => {
  it("redirects a locked lesson to the list", () => {
    renderAt("/en/mathematics/math-tips/doubles/drill");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Mental math tips");
  });

  it("runs a 10-question drill, toggles the tip, shows steps on a wrong answer and ends with a score", () => {
    renderAt("/en/mathematics/math-tips/count-on/drill");
    expect(screen.getByText("Free practice against the clock. Nothing is saved and no stars change.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "10 questions" }));
    expect(screen.queryByText(/^Tip/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show the tip" }));
    expect(screen.getByRole("button", { name: "Hide the tip" })).toBeTruthy();
    for (let i = 0; i < 10; i++) {
      fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "-999" } });
      fireEvent.click(screen.getByRole("button", { name: "Check" }));
      expect(screen.getByRole("status").textContent).toContain("Not quite");
      fireEvent.click(screen.getByRole("button", { name: i === 9 ? "See my result" : "Next" }));
    }
    expect(screen.getByText(/Score: 0 \/ 10/)).toBeTruthy();
    expect(screen.getByText(/target/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Print this technique" }).getAttribute("href")).toBe(
      "/en/mathematics/math-tips/count-on/sheet",
    );
    fireEvent.click(screen.getByRole("button", { name: "Again" }));
    expect(screen.getByLabelText("Your answer")).toBeTruthy();
    expect(window.localStorage.getItem(mathTipsKey("kid1"))).toBeNull();
  });

  it("offers 20 and 30 questions, in French too", () => {
    renderAt("/fr/mathematics/math-tips/count-on/drill");
    expect(screen.getByRole("button", { name: "20 questions" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "30 questions" }));
    expect(screen.getByRole("button", { name: "Montrer l'astuce" })).toBeTruthy();
    expect(screen.getByText("1 / 30")).toBeTruthy();
  });
});

describe("entry points", () => {
  it("list rows link to Practise (open lessons) and Print (all)", () => {
    renderAt("/en/mathematics/math-tips");
    expect(screen.getAllByRole("link", { name: /^Print: / }).length).toBeGreaterThan(50);
    const practise = screen.getAllByRole("link", { name: /^Practise: / });
    expect(practise).toHaveLength(1);
    expect(practise[0]!.getAttribute("href")).toBe("/en/mathematics/math-tips/count-on/drill");
  });

  it("lesson page links to both modes", () => {
    renderAt("/en/mathematics/math-tips/count-on");
    expect(screen.getByRole("link", { name: "Practise" }).getAttribute("href")).toBe(
      "/en/mathematics/math-tips/count-on/drill",
    );
    expect(screen.getByRole("link", { name: "Print" }).getAttribute("href")).toBe(
      "/en/mathematics/math-tips/count-on/sheet",
    );
  });
});
