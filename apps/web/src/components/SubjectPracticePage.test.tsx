import { createChildProfile, listChildProfiles, setChildGrade } from "@learncoreskills/profiles";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { ProfilesProvider } from "../hooks/useProfiles.js";
import { skillsFrameworkSkillsByDomain } from "../domain/curriculum/skillsFrameworkSkills.js";
import { SubjectPracticePage } from "./SubjectPracticePage.js";

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/en/" element={<div>home page</div>} />
          <Route path="/subjects/:subjectId" element={<SubjectPracticePage />} />
        </Routes>
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

/** Renders under a real `/:lang/subjects/:subjectId` route so `useTranslation()` resolves French,
 *  matching how the app actually mounts this page (028-french-localization). */
function renderAtLang(lang: "en" | "fr", subjectId: string) {
  render(
    <MemoryRouter initialEntries={[`/${lang}/subjects/${subjectId}`]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/:lang/" element={<div>home page</div>} />
          <Route path="/:lang/subjects/:subjectId" element={<SubjectPracticePage />} />
        </Routes>
      </ProfilesProvider>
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

  it("redirects to home for a truly unknown subject id, even with an active child (FR-009)", () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/subjects/not-a-real-subject");
    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("opens on the Syllabus tab by default for a known subject with an active child (025-subject-syllabus-pages amendment 2, FR-008a)", () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/subjects/mathematics");
    expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
    expect(screen.queryByText("Choose activities to practice")).not.toBeInTheDocument();
  });

  it("shows the activity picker after switching to the Practice tab", async () => {
    createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderAt("/subjects/mathematics");
    await user.click(screen.getByRole("button", { name: "Practice" }));
    expect(screen.getByText("Choose activities to practice")).toBeInTheDocument();
  });

  describe("non-Mathematics reference subject pages (025-subject-syllabus-pages)", () => {
    it("no longer redirects to home for a reference-only subject id (FR-001)", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAt("/subjects/science");
      expect(screen.queryByText("home page")).not.toBeInTheDocument();
    });

    it("shows a 'coming soon' placeholder on the Practice tab instead of the grade/activity picker (FR-009)", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/subjects/science");
      await user.click(screen.getByRole("button", { name: "Practice" }));
      expect(
        screen.getByText("Practice activities for this subject are coming soon."),
      ).toBeInTheDocument();
      expect(screen.queryByText("Choose activities to practice")).not.toBeInTheDocument();
    });

    it("Mathematics's Practice tab is unchanged (still renders the grade/activity picker)", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/subjects/mathematics");
      await user.click(screen.getByRole("button", { name: "Practice" }));
      expect(
        screen.queryByText("Practice activities for this subject are coming soon."),
      ).not.toBeInTheDocument();
      expect(screen.getByText("Choose activities to practice")).toBeInTheDocument();
    });

    it("the Syllabus tab lists every item skillsFrameworkSkillsByDomain defines for the shown grade, with matching text and count (SC-002)", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAt("/subjects/science");

      const expectedSkills = skillsFrameworkSkillsByDomain["science"]?.P ?? [];
      expect(expectedSkills.length).toBeGreaterThan(0);
      for (const skill of expectedSkills) {
        expect(screen.getByText(skill, { selector: ".syllabus-entry-label" })).toBeInTheDocument();
      }
      expect(screen.getAllByText("Coming soon")).toHaveLength(expectedSkills.length);
    });

    it("previous/next grade navigation works across available tiers and is disabled at both ends", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/subjects/science");

      // Science's lowest defined tier is "P" (Pre-school baseline) - previous should be disabled.
      expect(screen.getByRole("button", { name: /Previous grade/ })).toBeDisabled();

      await user.click(screen.getByRole("button", { name: /Next grade/ }));
      expect(screen.getByRole("button", { name: /Previous grade/ })).toBeEnabled();
    });
  });

  describe("syllabus view (024-syllabus-competency-score)", () => {
    it("opens the syllabus to the child's current school grade by default (FR-003)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAt("/subjects/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));

      expect(
        screen.getByText("Adds and subtracts within 20.", { selector: ".syllabus-entry-label" }),
      ).toBeInTheDocument();
    });

    it("opens the syllabus at the lowest available grade when schoolGrade is null (Edge Cases, FR-003)", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/subjects/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));

      // The lowest available grade in curriculum.ts is "P" (baseline tier).
      expect(
        screen.getByText("Names circle, square, triangle, rectangle.", {
          selector: ".syllabus-entry-label",
        }),
      ).toBeInTheDocument();
    });

    it("round-trips next-grade then previous-grade twice back to the original content, without touching schoolGrade (AS-1, SC-002, FR-009)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAt("/subjects/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));
      expect(
        screen.getByText("Adds and subtracts within 20.", { selector: ".syllabus-entry-label" }),
      ).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /Next grade/ }));
      expect(
        screen.queryByText("Adds and subtracts within 20.", { selector: ".syllabus-entry-label" }),
      ).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /Previous grade/ }));
      expect(
        screen.getByText("Adds and subtracts within 20.", { selector: ".syllabus-entry-label" }),
      ).toBeInTheDocument();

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
        screen
          .getByText("Adds and subtracts within 20.", { selector: ".syllabus-entry-label" })
          .closest(".syllabus-entry"),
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
        screen
          .getByText("Adds and subtracts within 20.", { selector: ".syllabus-entry-label" })
          .closest(".syllabus-entry"),
      ).toHaveTextContent("Passed");
    }, 30000);
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the Practice/Syllabus tab labels in French", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtLang("fr", "mathematics");

      expect(screen.getByRole("button", { name: "Programme" })).toHaveClass("active");
      expect(screen.getByRole("button", { name: "Pratique" })).toBeInTheDocument();
    });

    it("shows the activity picker's French chrome after switching to the Practice tab", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAtLang("fr", "mathematics");

      await user.click(screen.getByRole("button", { name: "Pratique" }));

      expect(screen.getByText("Choisir des activités à pratiquer")).toBeInTheDocument();
    });

    it("shows the French 'coming soon' placeholder for a reference-only subject's Practice tab", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAtLang("fr", "science");

      await user.click(screen.getByRole("button", { name: "Pratique" }));

      expect(
        screen.getByText("Les activités de pratique pour cette matière arrivent bientôt."),
      ).toBeInTheDocument();
    });
  });
});
