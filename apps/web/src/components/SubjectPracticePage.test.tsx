import { createChildProfile, listChildProfiles, setChildGrade } from "@learncoreskills/profiles";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { SubjectPracticePage } from "./SubjectPracticePage.js";

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<div>home page</div>} />
        <Route path="/subjects/:subjectId" element={<SubjectPracticePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

/** Answers every question in the currently-rendered addition session correctly. */
async function completeAdditionSession(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  for (let i = 0; i < 10; i++) {
    const equation = screen.getByText(/\+.*=/).textContent ?? "";
    const digits = equation.match(/\d+/g)!.map(Number);
    const sum = digits[0]! + digits[1]!;
    await user.type(screen.getByLabelText("answer"), String(sum));
    await user.click(screen.getByRole("button", { name: "Submit" }));
    if (i < 9) {
      await waitFor(() => expect(screen.getByText(`Question ${i + 2} of 10`)).toBeInTheDocument(), {
        timeout: 2000,
      });
    }
  }
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("SubjectPracticePage", () => {
  it("redirects to home when there is no active child (022-home-subjects-navigation FR-008)", () => {
    renderAt("/subjects/mathematics");
    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("redirects to home for an unknown subject id, even with an active child (FR-009)", () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/subjects/science");
    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("shows the activity picker for a known subject with an active child", () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/subjects/mathematics");
    expect(screen.getByText("Choose activities to practice")).toBeInTheDocument();
  });

  describe("syllabus view (024-syllabus-competency-score)", () => {
    it("opens the syllabus to the child's current school grade by default (FR-003)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAt("/subjects/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));

      expect(screen.getByText("Addition", { selector: ".syllabus-entry-label" })).toBeInTheDocument();
    });

    it("opens the syllabus at the lowest available grade when schoolGrade is null (Edge Cases, FR-003)", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/subjects/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));

      // The lowest available grade in curriculum.ts is "P" (baseline tier).
      expect(
        screen.getByText("Shape Recognition", { selector: ".syllabus-entry-label" }),
      ).toBeInTheDocument();
    });

    it("round-trips next-grade then previous-grade twice back to the original content, without touching schoolGrade (AS-1, SC-002, FR-009)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAt("/subjects/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));
      expect(screen.getByText("Addition", { selector: ".syllabus-entry-label" })).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /Next grade/ }));
      expect(
        screen.queryByText("Addition", { selector: ".syllabus-entry-label" }),
      ).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /Previous grade/ }));
      expect(screen.getByText("Addition", { selector: ".syllabus-entry-label" })).toBeInTheDocument();

      expect(
        listChildProfiles(window.localStorage).find((c) => c.id === child.id)?.currentGrade,
      ).toBe(1);
    });

    it("clicking a competency while browsing a non-current grade opens the session flow at the browsed grade, not the child's school grade (AS-4)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAt("/subjects/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));
      await user.click(screen.getByRole("button", { name: /Previous grade/ })); // -> "P" tier

      await user.click(screen.getByRole("button", { name: /Shape Recognition/ }));

      expect(screen.getByText(/Question 1 of/)).toBeInTheDocument();
      expect(
        listChildProfiles(window.localStorage).find((c) => c.id === child.id)?.currentGrade,
      ).toBe(1);
    });

    it("returns to the syllabus at the originating grade after completing sessions started there, reflecting the status change from Not yet to Passed (US3 AS-2)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAt("/subjects/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));
      expect(
        screen.getByText("Addition", { selector: ".syllabus-entry-label" }).closest(".syllabus-entry"),
      ).toHaveTextContent("Not yet");

      // Two 10-question sessions (20 correct answers total) cross FAST_PASS_ATTEMPTS at 100%,
      // moving Addition's status from "Not yet" to "Passed".
      for (let session = 0; session < 2; session++) {
        await user.click(screen.getByRole("button", { name: /Addition/ }));
        await completeAdditionSession(user);
        await waitFor(
          () => expect(screen.getByRole("button", { name: /Next grade/ })).toBeInTheDocument(),
          { timeout: 2000 },
        );
      }

      expect(
        screen.getByText("Addition", { selector: ".syllabus-entry-label" }).closest(".syllabus-entry"),
      ).toHaveTextContent("Passed");
    }, 30000);
  });
});
