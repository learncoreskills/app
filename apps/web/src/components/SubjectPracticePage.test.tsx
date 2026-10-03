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
          <Route path="/:subjectId" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade/activities" element={<SubjectPracticePage />} />
          {/* selectActivity() (SubjectPracticePage.tsx) navigates to this grade-scoped activity
           *  URL (App.tsx's own registered route) when starting a session, so it must be
           *  reachable here too, not just via renderAtDeepLink's dedicated harness. */}
          <Route
            path="/:lang/:subjectId/:grade/activity/:activitySlug.html"
            element={<SubjectPracticePage />}
          />
        </Routes>
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

/** Renders under a real `/:lang/:subjectId` route so `useTranslation()` resolves French,
 *  matching how the app actually mounts this page (028-french-localization). */
function renderAtLang(lang: "en" | "fr", subjectId: string) {
  render(
    <MemoryRouter initialEntries={[`/${lang}/${subjectId}`]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/:lang/" element={<div>home page</div>} />
          <Route path="/:lang/:subjectId" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade/activities" element={<SubjectPracticePage />} />
        </Routes>
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

/** Renders under the real `/:lang/:subjectId/...` deep-link routes (App.tsx,
 *  someimprovements.md #8) at `path` (already lang-prefixed, e.g.
 *  "/en/mathematics/skip-counting.html"). */
function renderAtDeepLink(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/:lang/" element={<div>home page</div>} />
          <Route path="/:lang/:subjectId" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade/activities" element={<SubjectPracticePage />} />
          {/* 041-syllabus-grade-url-structure (T018/T020): the new grade-scoped deep-link routes,
           *  alongside the old flat ones below (App.tsx's real route tree). */}
          <Route
            path="/:lang/:subjectId/:grade/syllabus/:itemSlug.html"
            element={<SubjectPracticePage />}
          />
          <Route
            path="/:lang/:subjectId/:grade/activity/:activitySlug.html"
            element={<SubjectPracticePage />}
          />
          <Route
            path="/:lang/:subjectId/activities/:activitySlug.html"
            element={<SubjectPracticePage />}
          />
          <Route path="/:lang/:subjectId/:itemSlug.html" element={<SubjectPracticePage />} />
        </Routes>
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

/** Answers every question in the currently-rendered addition session correctly. */
async function completeAdditionSession(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  for (let i = 0; i < 10; i++) {
    const equation =
      (await screen.findByText(/\+.*=/, { selector: ":not(a)" }, { timeout: 100000 })).textContent ?? "";
    const digits = equation.match(/\d+/g)!.map(Number);
    const sum = digits[0]! + digits[1]!;
    await user.type(screen.getByLabelText("answer"), String(sum));
    await user.click(screen.getByRole("button", { name: "Submit" }));
    if (i < 9) {
      await waitFor(() => expect(screen.getByText(`Question ${i + 2} of 10`)).toBeInTheDocument(), {
        timeout: 10000,
      });
    }
  }
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("SubjectPracticePage", () => {
  it("redirects to home when there is no active child (022-home-subjects-navigation FR-008)", () => {
    renderAt("/mathematics");
    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("redirects to home for a truly unknown subject id, even with an active child (FR-009)", () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/not-a-real-subject");
    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("opens on the Syllabus tab by default for a known subject with an active child (025-subject-syllabus-pages amendment 2, FR-008a)", () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/mathematics");
    expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
    expect(screen.getByRole("button", { name: "Activity" })).not.toHaveClass("active");
    expect(screen.queryByText("Activities for this subject are coming soon.")).not.toBeInTheDocument();
  });

  it("shows the grade-scoped activity buttons after switching to the Activity tab (someimprovements.md #7)", async () => {
    createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderAt("/mathematics");
    await user.click(screen.getByRole("button", { name: "Activity" }));
    // A new child with no school grade opens at the lowest available grade ("P") — Shape
    // Recognition is a "P"-tier baseline module, so its button is visible immediately.
    expect(screen.getByRole("button", { name: /Shape Recognition/ })).toBeInTheDocument();
  });

  describe("non-Mathematics reference subject pages (025-subject-syllabus-pages)", () => {
    it("no longer redirects to home for a reference-only subject id (FR-001)", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAt("/science");
      expect(screen.queryByText("home page")).not.toBeInTheDocument();
    });

    it("shows a 'coming soon' placeholder on the Activity tab instead of the grade/activity picker (FR-009)", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/science");
      await user.click(screen.getByRole("button", { name: "Activity" }));
      expect(screen.getByText("Activities for this subject are coming soon.")).toBeInTheDocument();
    });

    it("Mathematics's Activity tab is unchanged in kind (still renders real activity buttons)", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/mathematics");
      await user.click(screen.getByRole("button", { name: "Activity" }));
      expect(
        screen.queryByText("Activities for this subject are coming soon."),
      ).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Shape Recognition/ })).toBeInTheDocument();
    });

    it("the Syllabus tab lists every item skillsFrameworkSkillsByDomain defines for the shown grade, with matching text and count (SC-002)", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAt("/science");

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
      renderAt("/science");

      // Science's lowest defined tier is "P" (Pre-school baseline) - previous should be disabled.
      expect(screen.getByRole("button", { name: /Previous grade/ })).toBeDisabled();

      await user.click(screen.getByRole("button", { name: /Next grade/ }));
      expect(screen.getByRole("button", { name: /Previous grade/ })).toBeEnabled();
    });
  });

  describe("shared grade selection (someimprovements.md #7)", () => {
    it("keeps the same grade when switching between the Syllabus and Activity tabs", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/mathematics");

      // Starts at "P" (no school grade set) — advance to Grade 1 from the shared grade nav.
      await user.click(screen.getByRole("button", { name: /Next grade/ }));
      await user.click(screen.getByRole("button", { name: "Activity" }));
      expect(screen.getByRole("button", { name: "Addition" })).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Syllabus" }));
      expect(
        screen.getByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" }),
      ).toBeInTheDocument();
    });
  });

  describe("syllabus view (024-syllabus-competency-score)", () => {
    it("opens the syllabus to the child's current school grade by default (FR-003)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAt("/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));

      expect(
        screen.getByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" }),
      ).toBeInTheDocument();
    });

    it("opens the syllabus at the lowest available grade when schoolGrade is null (Edge Cases, FR-003)", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));

      // The lowest available grade in curriculum.ts is "P" (baseline tier).
      expect(
        screen.getByText("Places an object as told: in, on, under, next to, behind, in front of.", {
          selector: ".syllabus-entry-description",
        }),
      ).toBeInTheDocument();
    });

    it("round-trips next-grade then previous-grade twice back to the original content, without touching schoolGrade (AS-1, SC-002, FR-009)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAt("/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));
      expect(
        screen.getByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" }),
      ).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /Next grade/ }));
      expect(
        screen.queryByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" }),
      ).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /Previous grade/ }));
      expect(
        screen.getByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" }),
      ).toBeInTheDocument();

      expect(
        listChildProfiles(window.localStorage).find((c) => c.id === child.id)?.currentGrade,
      ).toBe(1);
    });

    it("clicking a competency while browsing a non-current grade opens the session flow at the browsed grade, not the child's school grade (AS-4)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAt("/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));
      await user.click(screen.getByRole("button", { name: /Previous grade/ })); // -> "P" tier

      await user.click(screen.getByRole("button", { name: /Shape Recognition/ }));

      expect(await screen.findByText(/Question 1 of/, {}, { timeout: 100000 })).toBeInTheDocument();
      expect(
        listChildProfiles(window.localStorage).find((c) => c.id === child.id)?.currentGrade,
      ).toBe(1);
    });

    it("returns to the syllabus at the originating grade after completing sessions started there, reflecting the status change from Not yet to Passed (US3 AS-2)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAt("/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));
      expect(
        screen
          .getByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" })
          .closest(".syllabus-entry"),
      ).toHaveTextContent("Not yet");

      // Two 10-question sessions (20 correct answers total) cross FAST_PASS_ATTEMPTS at 100%,
      // moving Addition's status from "Not yet" to "Passed".
      for (let session = 0; session < 2; session++) {
        await user.click(screen.getByRole("button", { name: "Addition" }));
        await completeAdditionSession(user);
        await waitFor(
          () => expect(screen.getByRole("button", { name: /Next grade/ })).toBeInTheDocument(),
          { timeout: 10000 },
        );
      }

      expect(
        screen
          .getByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" })
          .closest(".syllabus-entry"),
      ).toHaveTextContent("Passed");
    }, 240000);
  });

  describe("Activities tab status+score (048-syllabus-progress-score, US2)", () => {
    it("shows the identical status+score fraction as the Syllabus tab for a shared fixture competency (AS-1)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAt("/mathematics");

      await user.click(screen.getByRole("button", { name: "Syllabus" }));
      // Two 10-question sessions (20 correct answers total) cross FAST_PASS_ATTEMPTS at 100%,
      // giving Addition ("math.addition.mental") a defined score fraction and "Passed" status
      // (same fixture as the "returns to the syllabus..." test above).
      for (let session = 0; session < 2; session++) {
        await user.click(screen.getByRole("button", { name: "Addition" }));
        await completeAdditionSession(user);
        await waitFor(
          () => expect(screen.getByRole("button", { name: /Next grade/ })).toBeInTheDocument(),
          { timeout: 10000 },
        );
      }

      const syllabusEntry = screen
        .getByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" })
        .closest(".syllabus-entry");
      expect(syllabusEntry).toHaveTextContent("Passed");
      expect(syllabusEntry).toHaveTextContent("20/20");

      await user.click(screen.getByRole("button", { name: "Activity" }));
      const activityTile = screen
        .getByRole("button", { name: "Addition" })
        .closest(".activity-standalone-tile");
      expect(activityTile).toHaveTextContent("Passed");
      expect(activityTile).toHaveTextContent("20/20");
    }, 240000);

    // No exercise in this codebase is wired to a "Reference" (untracked) row's generated slug —
    // `activitiesForRow`'s rowId match against a real competency id makes that combination
    // unreachable with real fixtures (AS-2's other half, "no status/score for a Reference-backed
    // activity", is instead covered structurally by the `statusLabel !== "Reference"` guard in
    // SubjectPracticePage.tsx and by subjectSyllabus.ts's own tests). This covers the reachable
    // half of AS-2: a tracked competency with no recorded attempts yet shows no score fraction.
    it("shows no score fraction for a tracked competency with no recorded attempts yet (AS-2)", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/mathematics");
      await user.click(screen.getByRole("button", { name: "Activity" }));

      const tile = screen
        .getByRole("button", { name: /Shape Recognition/ })
        .closest(".activity-standalone-tile");
      expect(tile?.querySelector(".activity-standalone-score")).toBeNull();
    });
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the Syllabus/Activity tab labels in French", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtLang("fr", "mathematics");

      expect(screen.getByRole("button", { name: "Programme" })).toHaveClass("active");
      expect(screen.getByRole("button", { name: "Activité" })).toBeInTheDocument();
    });

    // someimprovements.md #13: exercise labels are now translated via
    // `activitiesForRow`/`resolveContent` (previously always English, the bug this test used to
    // encode) — same as the pre-existing Syllabus activity chips.
    it("shows the translated activity buttons after switching to the Activity tab", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAtLang("fr", "mathematics");

      await user.click(screen.getByRole("button", { name: "Activité" }));

      expect(screen.getByRole("button", { name: /Reconnaissance des formes/ })).toBeInTheDocument();
    });

    it("shows the French 'coming soon' placeholder for a reference-only subject's Activity tab", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAtLang("fr", "science");

      await user.click(screen.getByRole("button", { name: "Activité" }));

      expect(
        screen.getByText("Les activités pour cette matière arrivent bientôt."),
      ).toBeInTheDocument();
    });
  });

  // someimprovements.md (#8): per-syllabus-entry / per-activity deep links.
  describe("deep links (someimprovements.md #8)", () => {
    it("opens the Syllabus tab at the grade containing the linked item, with it highlighted", () => {
      createChildProfile(window.localStorage, "Alex");
      // math.geometry.baseline-shapes ("Places an object as told: in, on, under, next to, behind, in front of.") is a P-tier
      // row — its URL slug is its competency id's last segment, "baseline-shapes".
      renderAtDeepLink("/en/mathematics/baseline-shapes.html");

      expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
      const row = screen
        .getByText("Places an object as told: in, on, under, next to, behind, in front of.", { selector: ".syllabus-entry-description" })
        .closest(".syllabus-entry");
      expect(row).toHaveClass("syllabus-entry-highlighted");
    });

    it("falls back to the default grade for an unrecognized item slug, without crashing", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink("/en/mathematics/not-a-real-slug.html");

      expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
    });

    it("opens the Activity tab and highlights the matching activity for an activity deep link", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink("/en/mathematics/activities/baseline-shape-recognition.html");

      expect(screen.getByRole("button", { name: "Activity" })).toHaveClass("active");
      const button = screen.getByRole("button", { name: /Shape Recognition/ });
      expect(button).toHaveClass("activity-standalone-button-highlighted");
    });

    it("still redirects home for a deep link with no active child", () => {
      renderAtDeepLink("/en/mathematics/baseline-shapes.html");
      expect(screen.getByText("home page")).toBeInTheDocument();
    });
  });

  // 041-syllabus-grade-url-structure (T020): (a) the new grade-scoped route renders using the
  // URL's own `:grade` param directly, with no need for findGradeForItemSlug's all-grades search;
  // (b) the old flat route (no `:grade` param) still renders correctly via that same
  // grade-inference fallback — regression guard for FR-005/US3 back-compat.
  describe("grade-scoped deep links (041-syllabus-grade-url-structure)", () => {
    it("(a) opens the Syllabus tab at the URL's own :grade param, with the item highlighted, for the new grade-scoped route", () => {
      createChildProfile(window.localStorage, "Alex");
      // math.geometry.baseline-shapes is a P-tier row; the grade-scoped URL states that grade
      // directly rather than relying on a same-slug search across every grade.
      renderAtDeepLink("/en/mathematics/P/syllabus/baseline-shapes.html");

      expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
      const row = screen
        .getByText("Places an object as told: in, on, under, next to, behind, in front of.", { selector: ".syllabus-entry-description" })
        .closest(".syllabus-entry");
      expect(row).toHaveClass("syllabus-entry-highlighted");
    });

    it("(a) opens the Activity tab at the URL's own :grade param for the new grade-scoped activity route", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink("/en/mathematics/P/activity/baseline-shape-recognition.html");

      expect(screen.getByRole("button", { name: "Activity" })).toHaveClass("active");
      const button = screen.getByRole("button", { name: /Shape Recognition/ });
      expect(button).toHaveClass("activity-standalone-button-highlighted");
    });

    it("(a) lands on Grade 1 (not the default P grade) when the URL's own :grade param says G1", () => {
      createChildProfile(window.localStorage, "Alex");
      // math.addition.mental ("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.") is a G1-tier row — a new child
      // with no school grade would otherwise default to "P"; the grade-scoped URL overrides that
      // default via the param alone, its slug being the competency id's last segment, "mental".
      renderAtDeepLink("/en/mathematics/G1/syllabus/mental.html");

      expect(
        screen.queryByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" }),
      ).toBeInTheDocument();
    });

    it("(b) the old flat route still renders correctly via the existing grade-inference fallback (regression guard)", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink("/en/mathematics/baseline-shapes.html");

      expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
      const row = screen
        .getByText("Places an object as told: in, on, under, next to, behind, in front of.", { selector: ".syllabus-entry-description" })
        .closest(".syllabus-entry");
      expect(row).toHaveClass("syllabus-entry-highlighted");
    });

    it("404s (instead of guessing a grade) for a grade-scoped route with an unrecognized :grade value", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink("/en/mathematics/not-a-real-grade/syllabus/baseline-shapes.html");

      expect(screen.queryByRole("button", { name: "Syllabus" })).not.toBeInTheDocument();
    });

    describe("explicit grade URLs (one URL = one page)", () => {
      it("redirects the bare subject URL to the child's grade URL", () => {
        createChildProfile(window.localStorage, "Alex");
        renderAtDeepLink("/en/mathematics");
        expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
        expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(/Pre-school/);
      });

      it("shows the grade named in /:subjectId/:grade, whoever the child is", () => {
        createChildProfile(window.localStorage, "Alex");
        renderAtDeepLink("/en/mathematics/g2");
        expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(/Grade 2/);
        expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
      });

      it("opens the Activity tab at /:subjectId/:grade/activities", () => {
        createChildProfile(window.localStorage, "Alex");
        renderAtDeepLink("/en/mathematics/g2/activities");
        expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(/Grade 2/);
        expect(screen.getByRole("button", { name: "Activity" })).toHaveClass("active");
      });

      it("is a 404 for an unknown grade segment", () => {
        createChildProfile(window.localStorage, "Alex");
        renderAtDeepLink("/en/mathematics/g9");
        expect(screen.queryByRole("button", { name: "Syllabus" })).not.toBeInTheDocument();
      });

      it("moves the URL when switching tab or grade", async () => {
        const user = userEvent.setup();
        createChildProfile(window.localStorage, "Alex");
        renderAtDeepLink("/en/mathematics/g2");
        await user.click(screen.getByRole("button", { name: "Activity" }));
        expect(screen.getByRole("button", { name: "Activity" })).toHaveClass("active");
        await user.click(screen.getByRole("button", { name: /Next grade/ }));
        expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(/Grade 3/);
        expect(screen.getByRole("button", { name: "Activity" })).toHaveClass("active");
      });
    });
  });

  // someimprovements.md (#8b): clickable titles linking to each item's own deep-link page.
  describe("clickable titles (someimprovements.md #8b)", () => {
    it("links a syllabus row's title to its own grade-scoped /:id/:grade/syllabus/:slug.html page", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtLang("en", "mathematics");

      const link = screen.getByRole("link", { name: /Move by direction words/ });
      expect(link).toHaveAttribute("href", "/en/mathematics/p/syllabus/preschool-movement.html");
    });

    it("gives each Activity-tab tile a corner link to its own grade-scoped /:grade/activity/:key.html page", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAtLang("en", "mathematics");
      await user.click(screen.getByRole("button", { name: "Activity" }));

      const link = screen.getByRole("link", { name: /Shape Recognition/ });
      expect(link).toHaveAttribute(
        "href",
        "/en/mathematics/p/activity/baseline-shape-recognition.html",
      );
      // The tile itself is a separate element that still starts a session on click (#11) — the
      // link doesn't replace or wrap it.
      expect(screen.getByRole("button", { name: /Shape Recognition/ })).toBeInTheDocument();
    });
  });
});
