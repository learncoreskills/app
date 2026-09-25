import { createChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { TopicMasteryTags } from "./TopicMasteryTags.js";
import { appendMasterySignal } from "../storage/masterySignals.js";

function recordSignals(
  childId: string,
  competencyId: string,
  grade: number,
  count: number,
  correctCount: number,
): void {
  for (let i = 0; i < count; i++) {
    appendMasterySignal(childId, {
      competencyId,
      grade,
      correct: i < correctCount,
      timeMs: 1000,
      timestamp: i,
      questionId: `${competencyId}-${grade}-${i}`,
      correctAnswer: 1,
      submittedAnswer: i < correctCount ? 1 : 0,
    });
  }
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("TopicMasteryTags", () => {
  it("renders nothing for a child who has never practiced any topic (spec.md AS-3)", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    const { container } = render(<TopicMasteryTags childId={child.id} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders exactly one tag for a child who has practiced exactly one topic", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    // 70% stays below MASTERY_THRESHOLD (80%), so the topic's derived grade stays at G1 — a
    // mastered score would instead bump deriveTopicGrade to G2 (024-syllabus-competency-score).
    recordSignals(child.id, "math.addition.mental", 1, 20, 14);

    render(<TopicMasteryTags childId={child.id} />);

    expect(screen.getByText("Addition")).toBeInTheDocument();
    expect(screen.getByText("G1")).toBeInTheDocument();
    expect(screen.getByText("70%")).toBeInTheDocument();
  });

  it("renders one independently-labeled tag per practiced topic when two topics are practiced (spec.md AS-2)", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    recordSignals(child.id, "math.addition.mental", 1, 20, 14);
    recordSignals(child.id, "math.multiplication.mental", 1, 20, 6);

    render(<TopicMasteryTags childId={child.id} />);

    expect(screen.getByText("Addition")).toBeInTheDocument();
    expect(screen.getByText("70%")).toBeInTheDocument();
    expect(screen.getByText("Multiplication")).toBeInTheDocument();
    expect(screen.getByText("30%")).toBeInTheDocument();
  });

  it("shows a not-enough-attempts state instead of a bare percentage below the minimum attempt count", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    recordSignals(child.id, "math.addition.mental", 1, 3, 3);

    render(<TopicMasteryTags childId={child.id} />);

    expect(screen.getByText("Addition")).toBeInTheDocument();
    expect(screen.getByText("Not enough attempts yet")).toBeInTheDocument();
    expect(screen.queryByText("100%")).not.toBeInTheDocument();
  });

  it("labels a multi-competency baseline exercise's tag with its own sub-skill label, not the whole exercise's label", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    // baseline-counting-quantities covers 4 sub-competencies; only "subitizing" is attempted here.
    recordSignals(child.id, "math.number-sense.baseline-subitizing", 1, 5, 5);

    render(<TopicMasteryTags childId={child.id} />);

    expect(screen.getByText("Subitizing to 5")).toBeInTheDocument();
    expect(screen.queryByText("Counting to 20")).not.toBeInTheDocument();
  });

  describe("French localization (028-french-localization)", () => {
    it('shows "Pas encore assez d\'essais" instead of a bare percentage below the minimum attempt count, in French', () => {
      const child = createChildProfile(window.localStorage, "Alex");
      recordSignals(child.id, "math.addition.mental", 1, 3, 3);

      render(
        <MemoryRouter initialEntries={["/fr/parent"]}>
          <Routes>
            <Route path="/:lang/*" element={<TopicMasteryTags childId={child.id} />} />
          </Routes>
        </MemoryRouter>,
      );

      expect(screen.getByText("Pas encore assez d'essais")).toBeInTheDocument();
      expect(screen.queryByText("100%")).not.toBeInTheDocument();
    });
  });
});
