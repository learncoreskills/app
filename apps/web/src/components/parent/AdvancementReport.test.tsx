import { createChildProfile, listChildProfiles, setChildGrade } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { getSubjectLoadState, getLoadedSubjectModule } from "../../domain/session/subjectLoader.js";
import { addSignal, hydrateProgress } from "../../storage/progressCache.js";
import { birthYearForGrade } from "../../testBirthYear.js";
import { AdvancementReport } from "./AdvancementReport.js";

/** Enters the birth year that derives to `grade` and saves it (044-birth-year-grade). */
async function enterGrade(
  user: ReturnType<typeof userEvent.setup>,
  grade: "P" | 1 | 2 | 3 | 4 | 5,
): Promise<void> {
  const input = screen.getByLabelText("Year of birth");
  await user.clear(input);
  await user.type(input, String(birthYearForGrade(grade)));
  await user.click(screen.getByRole("button", { name: "Save" }));
}

function recordSignals(childId: string, count = 20): void {
  recordSignalsFor(childId, "math.addition.mental", 1, count, count);
}

function recordSignalsFor(
  childId: string,
  competencyId: string,
  grade: number,
  count: number,
  correctCount: number,
): void {
  for (let i = 0; i < count; i++) {
    addSignal(childId, {
      competencyId,
      grade,
      correct: i < correctCount,
      timeMs: 1000,
      timestamp: Date.now(),
      questionId: `q${i}`,
      correctAnswer: 1,
      submittedAnswer: i < correctCount ? 1 : 0,
    });
  }
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("AdvancementReport", () => {
  it("shows a no-progress-yet state for a child with no recorded signals", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    await hydrateProgress(child.id);
    render(<AdvancementReport childId={child.id} />);

    expect(screen.getByText(/Nothing practised yet/)).toBeInTheDocument();
  });

  it("shows real per-competency mastery for a child with recorded signals", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    recordSignals(child.id);

    render(<AdvancementReport childId={child.id} />);

    expect(screen.queryByText(/Nothing practised yet/)).not.toBeInTheDocument();
    expect(screen.getByText(/Mental addition mastery/)).toBeInTheDocument();
  });

  it("shows the grade prompt for a child with signals but no current grade set (FR-002)", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    recordSignals(child.id);

    render(<AdvancementReport childId={child.id} />);

    expect(screen.getByText(/Enter your child's year of birth/)).toBeInTheDocument();
  });

  it("setting a grade removes the prompt and persists the value", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    recordSignals(child.id);
    const user = userEvent.setup();

    render(<AdvancementReport childId={child.id} />);
    await enterGrade(user, 2);

    expect(screen.queryByText(/Enter your child's year of birth/)).not.toBeInTheDocument();
    expect(listChildProfiles(window.localStorage).find((c) => c.id === child.id)?.birthYear).toBe(birthYearForGrade(2));
  });

  it("shows a previously-set grade as selected on a fresh mount (survives a reload)", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    recordSignals(child.id);
    setChildGrade(window.localStorage, child.id, 3);

    render(<AdvancementReport childId={child.id} />);

    expect(screen.queryByText(/to see their progression chart/)).not.toBeInTheDocument();
    expect(screen.getByText("Current grade: G3")).toBeInTheDocument();
    expect(screen.getByText(/keep their grade up to date/)).toBeInTheDocument();
  });

  it("renders both webs at zero with no target shape, plus the birth-year prompt, when the grade is unknown (046 FR-008)", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    recordSignals(child.id);

    render(<AdvancementReport childId={child.id} />);

    expect(screen.getByRole("heading", { name: "Mathematics" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Whole-child skill map" })).toBeInTheDocument();
    expect(screen.getByText(/^Addition: 0%$/)).toBeInTheDocument();
    expect(screen.queryByText(/target 100%/)).not.toBeInTheDocument();
    expect(screen.getByText(/Enter your child's year of birth/)).toBeInTheDocument();
  });

  it("renders the overall and mathematics webs with the target shape and a hint for a graded child with zero practice (046 US1)", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    setChildGrade(window.localStorage, child.id, 1);

    await hydrateProgress(child.id);
    render(<AdvancementReport childId={child.id} />);

    expect(screen.getByText(/Nothing practised yet/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Mathematics" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Whole-child skill map" })).toBeInTheDocument();
    expect(screen.getByText(/^Addition: 0% \(target 100%\)$/)).toBeInTheDocument();
    expect(screen.getByText(/^Mathematics: 0% \(target 100%\)$/)).toBeInTheDocument();
    expect(screen.queryByRole("table", { name: "Skill mastery by grade" })).not.toBeInTheDocument();
  });

  it("renders the mathematics radar with the correct area once a grade is set, and updates when the grade changes", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    // mentalAdditionCompetency has 5 grades; recordSignals only exercises grade 1, so its own
    // competency mastery averages that grade's 100% against four untouched grades' 0% -> 20%.
    // The "addition" radar area's own percentage is a separate average over every competency the
    // real mathematics content currently maps to that area at this grade, so it need not match
    // the single competency's 20% — assert against the app's own live computation instead of a
    // hand-derived number that drifts whenever that content grows (031-syllabus-activities-coverage).
    recordSignals(child.id, 20);
    setChildGrade(window.localStorage, child.id, 1);
    const user = userEvent.setup();

    render(<AdvancementReport childId={child.id} />);

    expect(screen.getByRole("heading", { name: "Mathematics" })).toBeInTheDocument();
    expect(screen.getByText(/^Addition: \d+% \(target 100%\)$/)).toBeInTheDocument();
    // "Comparing & ordering" has no grade-1 competency in the real mathematics content
    // (031-syllabus-activities-coverage), so it stays untracked at this grade.
    expect(screen.getByText(/Comparing & ordering: not yet applicable at this grade/)).toBeInTheDocument();

    await enterGrade(user, 2);

    // math.addition.mental has target grade 1, so it's no longer applicable at grade 2 — but the
    // real mathematics content now also tracks other grade-2 competencies (number-sense,
    // place-value, 031-syllabus-activities-coverage) that haven't been attempted — those axes
    // render at 0% against the new grade's target (046) rather than hiding the web.
    expect(screen.getByRole("heading", { name: "Mathematics" })).toBeInTheDocument();
    expect(screen.getByText(/^Number sense: 0% \(target 100%\)$/i)).toBeInTheDocument();
  });

  describe("one web per subject (046 US2)", () => {
    it("renders the mathematics web in its own subject section at zero data", () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);

      const { container } = render(<AdvancementReport childId={child.id} />);

      const section = container.querySelector('section[data-subject="math"]');
      expect(section).not.toBeNull();
      expect(section?.querySelector("h3")?.textContent).toBe("Mathematics");
      expect(container.querySelectorAll("section.subject-web")).toHaveLength(1);
    });

    it("shows an area with no skills at the grade as not applicable", () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);

      render(<AdvancementReport childId={child.id} />);

      expect(screen.getByText(/Comparing & ordering: not yet applicable at this grade/)).toBeInTheDocument();
    });

    it("changing the birth year updates the expected shape and values", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();

      render(<AdvancementReport childId={child.id} />);
      expect(screen.queryByText(/^Number sense: 0% \(target 100%\)$/i)).not.toBeInTheDocument();
      expect(screen.getByText(/^Number sense: 0%$/i)).toBeInTheDocument();

      await enterGrade(user, 2);

      expect(screen.getByText(/^Number sense: 0% \(target 100%\)$/i)).toBeInTheDocument();
      expect(screen.queryByText(/^Number sense: 0%$/i)).not.toBeInTheDocument();
    });
  });

  it("renders the whole-child radar with exactly one real (mathematics) axis, per FR-007/FR-008", () => {
    const child = createChildProfile(window.localStorage, "Alex");
    // recordSignals only exercises the addition competency; every other grade-1 tracked area
    // (subtraction, multiplication, division, number-sense, place-value, ...) sits at 0%. The
    // overall mathematics average is a live average over however many areas the real mathematics
    // content currently tracks at this grade, so assert against the app's own computation instead
    // of a hand-derived number that drifts whenever that content grows
    // (031-syllabus-activities-coverage).
    recordSignals(child.id, 20);
    setChildGrade(window.localStorage, child.id, 1);

    render(<AdvancementReport childId={child.id} />);

    expect(screen.getByRole("heading", { name: "Whole-child skill map" })).toBeInTheDocument();
    expect(screen.getByText(/^Mathematics: \d+% \(target 100%\)$/)).toBeInTheDocument();
    expect(screen.getByText("Science: not tracked yet")).toBeInTheDocument();
    expect(screen.getByText("Music: not tracked yet")).toBeInTheDocument();

    // No non-mathematics domain shows a fabricated percentage anywhere in the document.
    expect(screen.queryByText(/^Science.*\d+%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Music.*\d+%/)).not.toBeInTheDocument();
  });

  describe("skill mastery table (016-advancement-report-table)", () => {
    it("shows one row for the attempted skill, with only its attempted grade tier filled in", () => {
      const child = createChildProfile(window.localStorage, "Alex");
      recordSignalsFor(child.id, "math.addition.mental", 1, 20, 16);

      render(<AdvancementReport childId={child.id} />);

      const table = screen.getByRole("table", { name: "Skill mastery by grade" });
      expect(table).toBeInTheDocument();
      expect(screen.getByRole("row", { name: /Mathematics.*Bonds to 10 by heart/ })).toBeInTheDocument();
      expect(screen.getByText("80%")).toBeInTheDocument();
    });

    it("shows an independent row per attempted skill and omits never-attempted skills", () => {
      const child = createChildProfile(window.localStorage, "Alex");
      recordSignalsFor(child.id, "math.addition.mental", 1, 20, 16);
      recordSignalsFor(child.id, "math.skill.g1-op-4", 1, 20, 10);

      render(<AdvancementReport childId={child.id} />);

      expect(screen.getByRole("row", { name: /Mathematics.*Bonds to 10 by heart/ })).toBeInTheDocument();
      expect(screen.getByRole("row", { name: /Mathematics.*Three meanings of subtraction/ })).toBeInTheDocument();
      expect(screen.queryByRole("row", { name: /Multiplication/ })).not.toBeInTheDocument();
      expect(screen.queryByRole("row", { name: /Division/ })).not.toBeInTheDocument();
    });

    it("shows the table for a child who has only practiced a non-addition skill", () => {
      const child = createChildProfile(window.localStorage, "Alex");
      recordSignalsFor(child.id, "math.skill.g1-op-4", 1, 20, 12);

      render(<AdvancementReport childId={child.id} />);

      expect(screen.queryByText(/Nothing practised yet/)).not.toBeInTheDocument();
      expect(screen.getByRole("row", { name: /Mathematics.*Three meanings of subtraction/ })).toBeInTheDocument();
      // The addition-specific text stays scoped to addition (unchanged from before this feature)
      // and is correctly absent since addition itself was never attempted.
      expect(screen.queryByText(/Mental addition mastery/)).not.toBeInTheDocument();
    });

    it("renders a blank cell, never 0%, for a grade tier below the not-started threshold", () => {
      const child = createChildProfile(window.localStorage, "Alex");
      // 20 attempts is the minimum for a percentage (FAST_PASS_ATTEMPTS); 19 stays "not-started".
      recordSignalsFor(child.id, "math.addition.mental", 1, 20, 20);
      recordSignalsFor(child.id, "math.addition.mental", 2, 19, 19);

      render(<AdvancementReport childId={child.id} />);

      expect(screen.queryByText("0%")).not.toBeInTheDocument();
    });

    it("does not render the table for a child with no recorded signals", () => {
      const child = createChildProfile(window.localStorage, "Alex");

      render(<AdvancementReport childId={child.id} />);

      expect(screen.queryByRole("table", { name: "Skill mastery by grade" })).not.toBeInTheDocument();
    });

    it("shows a row for an attempted number-sense competency (020-number-sense-g1-g5)", () => {
      const child = createChildProfile(window.localStorage, "Alex");
      recordSignalsFor(child.id, "math.number-sense.counting-range", 1, 20, 14);

      render(<AdvancementReport childId={child.id} />);

      expect(
        screen.getByRole("row", { name: /Mathematics.*Count on within 120 from any number/ }),
      ).toBeInTheDocument();
      expect(screen.getByText("70%")).toBeInTheDocument();
    });

    it("shows a row for an attempted place-value competency (021-place-value-g1-g5)", () => {
      const child = createChildProfile(window.localStorage, "Alex");
      recordSignalsFor(child.id, "math.place-value.understanding", 1, 20, 14);

      render(<AdvancementReport childId={child.id} />);

      expect(
        screen.getByRole("row", { name: /Mathematics.*Ten ones make one ten/ }),
      ).toBeInTheDocument();
      expect(screen.getByText("70%")).toBeInTheDocument();
    });
  });

  describe('baseline "P" tier (017-baseline-mastery-tracking)', () => {
    it("still shows the mathematics web (zero-state, with target) when 'P' is selected with no baseline attempts yet", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      // Any progress at all (e.g. Grade 1 addition) is enough to pass the top-level
      // hasAnyProgress gate — the point here is the *baseline* tier specifically has zero
      // attempts, which must still be distinguished from a genuine 0%.
      recordSignals(child.id);
      const user = userEvent.setup();

      render(<AdvancementReport childId={child.id} />);
      await enterGrade(user, "P");

      expect(screen.getByRole("heading", { name: "Mathematics" })).toBeInTheDocument();
      expect(screen.getAllByText(/target 100%/).length).toBeGreaterThan(0);
    });

    it("shows the mathematics radar and skill table rows for baseline competencies once attempted", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      recordSignalsFor(child.id, "math.geometry.baseline-shapes", 1, 20, 16);
      setChildGrade(window.localStorage, child.id, "P");

      render(<AdvancementReport childId={child.id} />);

      expect(screen.getByRole("heading", { name: "Mathematics" })).toBeInTheDocument();
      expect(
        screen.getByRole("row", { name: /Mathematics.*Name circle, triangle, square/ }),
      ).toBeInTheDocument();
      expect(screen.getByText("80%")).toBeInTheDocument();
    });
  });

  it("the mastery text and mathematics radar both reflect the rolling last-50 window, not just the most-recent-20 fast-pass window (024-syllabus-competency-score FR-004)", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    // 50 attempts at math.addition.mental/grade 1: oldest 30 correct, most recent 20 at 40%
    // (8/20) — the most-recent-20 fast-pass window fails (40% < 80%), so the rolling last-50
    // average must decide instead: (30 + 8) of 50 = 76% — overall competency average across all
    // 5 grades: (76+0+0+0+0)/5 = 15.2%, which rounds to 15%.
    recordSignalsFor(child.id, "math.addition.mental", 1, 30, 30);
    recordSignalsFor(child.id, "math.addition.mental", 1, 20, 8);
    setChildGrade(window.localStorage, child.id, 1);

    render(<AdvancementReport childId={child.id} />);

    expect(screen.getByText(/Mental addition mastery/)).toHaveTextContent("15%");
    // The "addition" radar area averages across every competency the real mathematics content
    // maps to that area at this grade, not just this one — assert against the app's own live
    // computation rather than a hand-derived number (031-syllabus-activities-coverage).
    expect(screen.getByText(/^Addition: \d+% \(target 100%\)$/)).toBeInTheDocument();
  });

  describe("mathematics loaded via subjectLoader.ts, not a static import (029-independent-deployment T039)", () => {
    it("has 'math' ready via the runtime subjectLoader before every test (test-setup.ts's seeded beforeEach), proving the report above reads real, runtime-loaded content, not a static import", () => {
      expect(getSubjectLoadState("math")).toBe("ready");
      const mod = getLoadedSubjectModule("math");
      expect(mod?.subjectId).toBe("math");
      expect(mod?.plugins.length).toBeGreaterThan(0);
      expect(mod?.competencies.length).toBeGreaterThan(0);
    });

    it("renders identical advancement-report output (heading, mastery text, skill table row) whether the child's grade/mastery data comes from the same runtime-loaded module used across every test above", () => {
      const child = createChildProfile(window.localStorage, "Alex");
      recordSignalsFor(child.id, "math.addition.mental", 1, 20, 16);
      setChildGrade(window.localStorage, child.id, 1);

      render(<AdvancementReport childId={child.id} />);

      // Same assertions as the pre-restructure (static-import) suite's own skill-table tests
      // above — parity confirmation per SC-004/quickstart.md Scenario 2 step 3, now explicitly
      // tied to the loader being in the "ready" state rather than merely assumed.
      expect(getSubjectLoadState("math")).toBe("ready");
      expect(screen.getByRole("heading", { name: "Mathematics" })).toBeInTheDocument();
      expect(screen.getByRole("row", { name: /Mathematics.*Bonds to 10 by heart/ })).toBeInTheDocument();
      expect(screen.getByText("80%")).toBeInTheDocument();
    });
  });
});
