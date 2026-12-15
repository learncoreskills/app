import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LESSON_SLOTS, SLOT_COUNT, STAGE_LIST } from "../domain/mentalMath/techniques/index.js";
import { loadMathTipsProgress, mathTipsKey } from "../storage/mathTipsProgress.js";
import { MathTipsLessonPage } from "./MathTipsLessonPage.js";
import { MathTipsListPage } from "./MathTipsListPage.js";

vi.mock("../hooks/useProfiles.js", () => ({
  useProfiles: () => ({ activeChildId: "kid1" }),
}));

/** When set, every lesson is made of this single question (fraction, multiple choice, verbal expression). */
const forced = vi.hoisted(() => ({ question: null as null | Record<string, unknown> }));

vi.mock("../domain/mentalMath/techniques/index.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../domain/mentalMath/techniques/index.js")>();
  const q = (n: number) => ({ techniqueId: "count-on", expression: `${n} + 1`, answer: n + 1, steps: `${n} → ${n + 1}` });
  return {
    ...actual,
    generateLesson: (slot: number) => {
      if (forced.question) {
        const only = { techniqueId: "count-on", ...forced.question };
        return { slot, kind: "technique", techniqueId: "count-on", learn: only, guided: [only], speed: [only] };
      }
      return {
        slot,
        kind: slot % 5 === 0 ? "review" : "technique",
        techniqueId: slot % 5 === 0 ? undefined : actual.getSlot(slot)?.techniqueId,
        learn: q(1),
        guided: [q(2), q(3)],
        speed: Array.from({ length: 10 }, (_, i) => q(i + 4)),
      };
    },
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

beforeEach(() => {
  window.localStorage.clear();
  forced.question = null;
});

describe("MathTipsListPage", () => {
  it("opens only lesson 1 for a new child", () => {
    renderAt("/en/mathematics/math-tips");
    expect(screen.getAllByRole("link", { name: /^Count on/ })).toHaveLength(1);
    expect(screen.queryByRole("link", { name: "Doubles" })).toBeNull();
    expect(screen.getAllByText("Locked")).toHaveLength(SLOT_COUNT - 1);
  });

  it("unlocks the next lesson and shows stars and best time once passed", () => {
    SAVED({ "count-on": { bestAccuracy: 0.9, bestAvgSeconds: 4.2, stars: 3 } });
    renderAt("/en/mathematics/math-tips");
    expect(screen.getByRole("link", { name: "Doubles" })).toBeInTheDocument();
    expect(screen.getByLabelText("3 / 3 stars")).toBeInTheDocument();
    expect(screen.getByText(/4\.2/)).toBeInTheDocument();
  });

  it("shows every stage including stage 6 and counts from the catalogue", () => {
    renderAt("/en/mathematics/math-tips");
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(STAGE_LIST.length);
    expect(screen.getByRole("heading", { name: "6. Estimate and check" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(SLOT_COUNT);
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
    renderAt("/en/mathematics/math-tips/doubles");
    expect(screen.getByRole("heading", { name: "Mental math tips" })).toBeInTheDocument();
  });

  it("redirects an unknown lesson to the list", () => {
    renderAt("/en/mathematics/math-tips/nope");
    expect(screen.getByRole("heading", { name: "Mental math tips" })).toBeInTheDocument();
  });

  it("runs Learn, Try, Speed and unlocks the next lesson with stars", () => {
    renderAt("/en/mathematics/math-tips/count-on");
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
    expect(screen.getByRole("link", { name: "Next lesson" })).toHaveAttribute("href", "/en/mathematics/math-tips/doubles");
    const record = loadMathTipsProgress("kid1").lessons["count-on"]!;
    expect(record.bestAccuracy).toBe(1);
    expect(record.stars).toBeGreaterThanOrEqual(2);
  });

  it("does not unlock below 80 %", () => {
    renderAt("/en/mathematics/math-tips/count-on");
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
    expect(loadMathTipsProgress("kid1").lessons["count-on"]!.stars).toBe(0);
  });

  it("opens a review directly in Speed", () => {
    SAVED(Object.fromEntries(LESSON_SLOTS.slice(0, 4).map((s) => [s.id, { bestAccuracy: 1, bestAvgSeconds: 3, stars: 3 }])));
    renderAt("/en/mathematics/math-tips/review-1");
    expect(screen.getByText(/mix of the tricks/)).toBeInTheDocument();
    expect(screen.getByLabelText("Your answer")).toBeInTheDocument();
  });

  it("accepts an equivalent fraction for a fraction answer", () => {
    forced.question = { expression: "1/2 x 1/2", answer: 0.25, answerText: "1/4", fraction: { num: 1, den: 4 }, steps: "1 × 1 = 1, 2 × 2 = 4" };
    renderAt("/en/mathematics/math-tips/count-on");
    fireEvent.click(screen.getByRole("button", { name: "Let me try" }));
    answer("2/8");
    expect(screen.getByText("Correct!")).toBeInTheDocument();
  });

  it("runs a multiple-choice question without a typed answer", () => {
    forced.question = { expression: "48 x 31 ~", answer: 1500, answerText: "1500", choices: ["150", "1500", "15000"], steps: "50 × 30 = 1500" };
    renderAt("/en/mathematics/math-tips/count-on");
    fireEvent.click(screen.getByRole("button", { name: "Let me try" }));
    expect(screen.queryByLabelText("Your answer")).toBeNull();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    fireEvent.click(screen.getByRole("radio", { name: "150" }));
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByText(/Not quite/)).toBeInTheDocument();
  });

  it("localizes verbal expressions in French", () => {
    forced.question = { expression: "35% of 80", answer: 28, steps: "28" };
    renderAt("/fr/mathematics/math-tips/count-on");
    fireEvent.click(screen.getByRole("button", { name: "Je veux essayer" }));
    expect(screen.getByText("35 % de 80 =")).toBeInTheDocument();
    expect(screen.queryByText(/of/)).toBeNull();
  });
});
