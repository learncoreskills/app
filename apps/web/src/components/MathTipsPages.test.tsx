import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { loadMathTipsProgress, mathTipsKey } from "../storage/mathTipsProgress.js";
import { MathTipsLessonPage } from "./MathTipsLessonPage.js";
import { MathTipsListPage } from "./MathTipsListPage.js";

vi.mock("../hooks/useProfiles.js", () => ({
  useProfiles: () => ({ activeChildId: "kid1" }),
}));

vi.mock("../domain/mentalMath/techniques/index.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../domain/mentalMath/techniques/index.js")>();
  const q = (n: number) => ({ techniqueId: "count-on", expression: `${n} + 1`, answer: n + 1, steps: `${n} → ${n + 1}` });
  return {
    ...actual,
    generateLesson: (slot: number) => ({
      slot,
      kind: slot % 5 === 0 ? "review" : "technique",
      techniqueId: slot % 5 === 0 ? undefined : actual.getSlot(slot)?.techniqueId,
      learn: q(1),
      guided: [q(2), q(3)],
      speed: Array.from({ length: 10 }, (_, i) => q(i + 4)),
    }),
  };
});

const SAVED = (lessons: Record<string, { bestAccuracy: number; bestAvgSeconds: number | null; stars: number }>) =>
  window.localStorage.setItem(mathTipsKey("kid1"), JSON.stringify({ version: 1, lessons }));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/:lang/mathematics/math-tips" element={<MathTipsListPage />} />
        <Route path="/:lang/mathematics/math-tips/:lesson" element={<MathTipsLessonPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => window.localStorage.clear());

describe("MathTipsListPage", () => {
  it("opens only lesson 1 for a new child", () => {
    renderAt("/en/mathematics/math-tips");
    expect(screen.getAllByRole("link", { name: /Count on/ })).toHaveLength(1);
    expect(screen.queryByRole("link", { name: "Doubles" })).toBeNull();
    expect(screen.getAllByText("Locked").length).toBeGreaterThan(40);
  });

  it("unlocks the next lesson and shows stars and best time once passed", () => {
    SAVED({ "1": { bestAccuracy: 0.9, bestAvgSeconds: 4.2, stars: 3 } });
    renderAt("/en/mathematics/math-tips");
    expect(screen.getByRole("link", { name: "Doubles" })).toBeInTheDocument();
    expect(screen.getByLabelText("3 / 3 stars")).toBeInTheDocument();
    expect(screen.getByText(/4\.2/)).toBeInTheDocument();
  });

  it("is available in French", () => {
    renderAt("/fr/mathematics/math-tips");
    expect(screen.getByRole("heading", { name: "Astuces de calcul mental" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Compter en avançant" })).toBeInTheDocument();
  });
});

function answer(value: string) {
  fireEvent.change(screen.getByLabelText("Your answer"), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "Check" }));
}

describe("MathTipsLessonPage", () => {
  it("redirects a locked lesson to the list", () => {
    renderAt("/en/mathematics/math-tips/3");
    expect(screen.getByRole("heading", { name: "Mental math tips" })).toBeInTheDocument();
  });

  it("redirects an unknown lesson to the list", () => {
    renderAt("/en/mathematics/math-tips/abc");
    expect(screen.getByRole("heading", { name: "Mental math tips" })).toBeInTheDocument();
  });

  it("runs Learn, Try, Speed and unlocks the next lesson with stars", () => {
    renderAt("/en/mathematics/math-tips/1");
    expect(screen.getByText(/Start from the bigger number/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Let me try" }));

    answer("0"); // wrong: the steps show
    expect(screen.getByText(/Not quite/)).toHaveTextContent("2 → 3");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    answer("4");
    fireEvent.click(screen.getByRole("button", { name: "Start Speed" }));

    for (let i = 0; i < 10; i++) {
      answer(String(i + 5));
      fireEvent.click(screen.getByRole("button", { name: i === 9 ? "See my result" : "Next" }));
    }
    expect(screen.getByText(/100 %/)).toBeInTheDocument();
    expect(screen.getByText(/next lesson is open/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Next lesson" })).toHaveAttribute("href", "/en/mathematics/math-tips/2");
    const record = loadMathTipsProgress("kid1").lessons["1"]!;
    expect(record.bestAccuracy).toBe(1);
    expect(record.stars).toBeGreaterThanOrEqual(2);
  });

  it("does not unlock below 80 %", () => {
    renderAt("/en/mathematics/math-tips/1");
    fireEvent.click(screen.getByRole("button", { name: "Let me try" }));
    answer("3");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    answer("4");
    fireEvent.click(screen.getByRole("button", { name: "Start Speed" }));
    for (let i = 0; i < 10; i++) {
      answer("-1");
      fireEvent.click(screen.getByRole("button", { name: i === 9 ? "See my result" : "Next" }));
    }
    expect(screen.getByText(/Score 80 % or more/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Next lesson" })).toBeNull();
    expect(loadMathTipsProgress("kid1").lessons["1"]!.stars).toBe(0);
  });

  it("opens a review directly in Speed", () => {
    SAVED(Object.fromEntries([1, 2, 3, 4].map((s) => [String(s), { bestAccuracy: 1, bestAvgSeconds: 3, stars: 3 }])));
    renderAt("/en/mathematics/math-tips/5");
    expect(screen.getByText(/mix of the tricks/)).toBeInTheDocument();
    expect(screen.getByLabelText("Your answer")).toBeInTheDocument();
  });
});
