import { createChildProfile, listChildProfiles, setChildGrade } from "@learncoreskills/profiles";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { ProfilesProvider } from "../hooks/useProfiles.js";
import { skillsFrameworkSkillsByDomain } from "../domain/curriculum/skillsFrameworkSkills.js";
import { SubjectPracticePage } from "./SubjectPracticePage.js";

/** The Mathematics topic routes of App.tsx's real tree (grade overview aside): a topic's skills and
 *  activities, one skill, that skill's activities, and one activity — all nested under the grade. */
const topicRoutes = (
  <>
    <Route path="/:lang/:subjectId/:grade/:topic" element={<SubjectPracticePage />} />
    <Route path="/:lang/:subjectId/:grade/:topic/activities" element={<SubjectPracticePage />} />
    <Route path="/:lang/:subjectId/:grade/:topic/:skill" element={<SubjectPracticePage />} />
    <Route path="/:lang/:subjectId/:grade/:topic/:skill/activities" element={<SubjectPracticePage />} />
    <Route
      path="/:lang/:subjectId/:grade/:topic/:skill/activities/:activitySlug"
      element={<SubjectPracticePage />}
    />
  </>
);

/** Opens a Mathematics topic from the grade overview by clicking its tile (the topics load with the
 *  mathematics module, so the tile appears asynchronously). */
async function openTopic(user: ReturnType<typeof userEvent.setup>, name: string): Promise<void> {
  await user.click(await screen.findByRole("link", { name: new RegExp(name) }));
}

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/en/" element={<div>home page</div>} />
          <Route path="/:subjectId" element={<SubjectPracticePage />} />
          {/* The bare subject URL redirects to its grade's own URL (App.tsx's real route tree). */}
          <Route path="/:lang/:subjectId/:grade" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade/activity" element={<SubjectPracticePage />} />
          {topicRoutes}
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
          <Route path="/:lang/:subjectId/:grade/activity" element={<SubjectPracticePage />} />
          {topicRoutes}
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
          <Route path="/:lang/:subjectId/:grade/activity" element={<SubjectPracticePage />} />
          {topicRoutes}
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
    renderAt("/en/mathematics/p/geometry");
    expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
    expect(screen.getByRole("button", { name: "Activity" })).not.toHaveClass("active");
    expect(screen.queryByText("Activities for this subject are coming soon.")).not.toBeInTheDocument();
  });

  it("shows the grade-scoped activity buttons after switching to the Activity tab (someimprovements.md #7)", async () => {
    createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderAt("/en/mathematics/p/geometry");
    await user.click(screen.getByRole("button", { name: "Activity" }));
    // Shape Recognition is a "P"-tier baseline module in the Geometry topic, so its button is
    // visible on that topic's Activity tab.
    expect(await screen.findByRole("button", { name: /Shape Recognition/ })).toBeInTheDocument();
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
      renderAt("/en/mathematics/p/geometry");
      await user.click(screen.getByRole("button", { name: "Activity" }));
      expect(
        screen.queryByText("Activities for this subject are coming soon."),
      ).not.toBeInTheDocument();
      expect(await screen.findByRole("button", { name: /Shape Recognition/ })).toBeInTheDocument();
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
      renderAt("/en/mathematics/p/add-subtract");

      // Starts at "P" — advance to Grade 1 from the shared grade nav (Add & subtract exists there too).
      await user.click(screen.getByRole("button", { name: /Next grade/ }));
      await user.click(screen.getByRole("button", { name: "Activity" }));
      expect(await screen.findByRole("button", { name: "Addition" })).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Syllabus" }));
      expect(
        screen.getByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" }),
      ).toBeInTheDocument();
    });
  });

  describe("grade and tab live in the URL", () => {
    function renderWithLocation(path: string) {
      render(
        <MemoryRouter initialEntries={[path]}>
          <ProfilesProvider>
            <Routes>
              <Route path="/:lang/:subjectId" element={<SubjectPracticePage />} />
              <Route path="/:lang/:subjectId/:grade" element={<SubjectPracticePage />} />
              <Route path="/:lang/:subjectId/:grade/activity" element={<SubjectPracticePage />} />
              <Route
                path="/:lang/:subjectId/:grade/activity/:activitySlug.html"
                element={<SubjectPracticePage />}
              />
              {topicRoutes}
            </Routes>
            <LocationProbe />
          </ProfilesProvider>
        </MemoryRouter>,
      );
    }
    function LocationProbe() {
      return <output data-testid="pathname">{useLocation().pathname}</output>;
    }

    it("redirects the bare subject URL to the default grade's own URL", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderWithLocation("/en/mathematics");
      await waitFor(() => expect(screen.getByTestId("pathname")).toHaveTextContent("/en/mathematics/p"));
    });

    it("changes the URL with the grade, the topic and the tab, and a fresh load of that URL restores all three", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderWithLocation("/en/mathematics/p");

      await openTopic(user, "Add & subtract");
      expect(screen.getByTestId("pathname")).toHaveTextContent("/en/mathematics/p/add-subtract");
      await user.click(screen.getByRole("button", { name: /Next grade/ }));
      expect(screen.getByTestId("pathname")).toHaveTextContent("/en/mathematics/g1/add-subtract");
      await user.click(screen.getByRole("button", { name: "Activity" }));
      expect(screen.getByTestId("pathname")).toHaveTextContent(
        "/en/mathematics/g1/add-subtract/activities",
      );
      cleanup();

      // "Refresh": a new mount at the URL the user was on shows the same grade, topic and tab.
      renderWithLocation("/en/mathematics/g1/add-subtract/activities");
      expect(await screen.findByRole("button", { name: "Addition" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: /Grade 1/ })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Add & subtract" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Activity" })).toHaveClass("active");
    });

    it("shows the grade's topic tiles on the overview, with no tabs or rows", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderWithLocation("/en/mathematics/p");

      expect(await screen.findByRole("link", { name: /Numbers/ })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Geometry/ })).toHaveClass("topic-tile");
      expect(screen.queryByRole("button", { name: "Syllabus" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Activity" })).not.toBeInTheDocument();
      expect(document.querySelector(".syllabus-entry")).toBeNull();
    });

    it("keeps the topic on Previous/Next grade when the other grade has it, else lands on that grade's overview", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderWithLocation("/en/mathematics/p/geometry");

      // Geometry exists at Grade 1: the topic is kept.
      await user.click(screen.getByRole("button", { name: /Next grade/ }));
      expect(screen.getByTestId("pathname")).toHaveTextContent("/en/mathematics/g1/geometry");
      cleanup();

      // Mental math has rows at Grade 1 but none in the pre-school tier: Previous grade drops to
      // that grade's overview.
      renderWithLocation("/en/mathematics/g1/mental-math");
      await screen.findByRole("heading", { name: "Mental math" });
      await user.click(screen.getByRole("button", { name: /Previous grade/ }));
      await waitFor(() => expect(screen.getByTestId("pathname")).toHaveTextContent(/^\/en\/mathematics\/p$/));
      expect(await screen.findByRole("link", { name: /Geometry/ })).toBeInTheDocument();
    });

    it("shows a not-found page for an old /:grade/activity/:slug.html link (Mathematics moved its activities under their skill)", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderWithLocation("/en/mathematics/p/activity/baseline-shape-recognition.html");

      expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Activity" })).not.toBeInTheDocument();
    });

    it("redirects an unrecognised grade segment to the subject's default grade", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderWithLocation("/en/mathematics/not-a-grade");
      await waitFor(() => expect(screen.getByTestId("pathname")).toHaveTextContent("/en/mathematics/p"));
    });
  });

  describe("syllabus view (024-syllabus-competency-score)", () => {
    it("opens the syllabus to the child's current school grade by default (FR-003)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAtLang("en", "mathematics");

      await openTopic(user, "Add & subtract");

      expect(
        screen.getByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" }),
      ).toBeInTheDocument();
    });

    it("opens the syllabus at the lowest available grade when schoolGrade is null (Edge Cases, FR-003)", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAtLang("en", "mathematics");

      await openTopic(user, "Geometry");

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
      renderAtLang("en", "mathematics");

      await openTopic(user, "Add & subtract");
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
      renderAtLang("en", "mathematics");

      await openTopic(user, "Geometry");
      await user.click(screen.getByRole("button", { name: /Previous grade/ })); // -> "P" tier

      await user.click(await screen.findByRole("button", { name: /Shape Recognition/ }));

      expect(await screen.findByText(/Question 1 of/, {}, { timeout: 100000 })).toBeInTheDocument();
      expect(
        listChildProfiles(window.localStorage).find((c) => c.id === child.id)?.currentGrade,
      ).toBe(1);
    });

    it("returns to the syllabus at the originating grade after completing sessions started there, reflecting the status change from Not yet to Passed (US3 AS-2)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAtLang("en", "mathematics");

      await openTopic(user, "Add & subtract");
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
      renderAtLang("en", "mathematics");

      await openTopic(user, "Add & subtract");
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
      renderAt("/en/mathematics/p/geometry/activities");

      const tile = (await screen.findByRole("button", { name: /Shape Recognition/ }))
        .closest(".activity-standalone-tile");
      expect(tile?.querySelector(".activity-standalone-score")).toBeNull();
    });
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the Syllabus/Activity tab labels in French", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAt("/fr/mathematics/p/geometry");

      expect(screen.getByRole("button", { name: "Programme" })).toHaveClass("active");
      expect(screen.getByRole("button", { name: "Activité" })).toBeInTheDocument();
    });

    // someimprovements.md #13: exercise labels are now translated via
    // `activitiesForRow`/`resolveContent` (previously always English, the bug this test used to
    // encode) — same as the pre-existing Syllabus activity chips.
    it("shows the translated activity buttons after switching to the Activity tab", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/fr/mathematics/p/geometry");

      await user.click(screen.getByRole("button", { name: "Activité" }));

      expect(
        await screen.findByRole("button", { name: /Reconnaissance des formes/ }),
      ).toBeInTheDocument();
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
    it("opens the Syllabus tab at the linked item's grade and topic, with it highlighted", async () => {
      createChildProfile(window.localStorage, "Alex");
      // math.geometry.baseline-shapes ("Places an object as told: in, on, under, next to, behind, in front of.") is a P-tier
      // Geometry row — its URL slug is its competency id's last segment, "baseline-shapes".
      renderAtDeepLink("/en/mathematics/p/geometry/baseline-shapes");

      expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
      const row = (
        await screen.findByText("Places an object as told: in, on, under, next to, behind, in front of.", { selector: ".syllabus-entry-description" })
      ).closest(".syllabus-entry");
      expect(row).toHaveClass("syllabus-entry-highlighted");
    });

    it("shows a not-found page for a skill slug the topic doesn't have", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink("/en/mathematics/p/geometry/not-a-real-slug");

      expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Syllabus" })).not.toBeInTheDocument();
    });

    it("opens the Activity tab and highlights the matching activity for an activity deep link", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink("/en/mathematics/p/geometry/baseline-shapes/activities/baseline-shape-recognition");

      expect(screen.getByRole("button", { name: "Activity" })).toHaveClass("active");
      const button = await screen.findByRole("button", { name: /Shape Recognition/ });
      expect(button).toHaveClass("activity-standalone-button-highlighted");
    });

    it("still redirects home for a deep link with no active child", () => {
      renderAtDeepLink("/en/mathematics/p/geometry/baseline-shapes");
      expect(screen.getByText("home page")).toBeInTheDocument();
    });
  });

  // 041-syllabus-grade-url-structure (T020): (a) the new grade-scoped route renders using the
  // URL's own `:grade` param directly, with no need for findGradeForItemSlug's all-grades search;
  // (b) the old flat route (no `:grade` param) still renders correctly via that same
  // grade-inference fallback — regression guard for FR-005/US3 back-compat.
  describe("grade-scoped deep links (041-syllabus-grade-url-structure)", () => {
    it("(a) opens the Syllabus tab at the URL's own :grade param, with the item highlighted, for the grade-and-topic-scoped route", async () => {
      createChildProfile(window.localStorage, "Alex");
      // math.geometry.baseline-shapes is a P-tier row; the grade-scoped URL states that grade
      // directly rather than relying on a same-slug search across every grade.
      renderAtDeepLink("/en/mathematics/P/geometry/baseline-shapes");

      expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
      const row = (
        await screen.findByText("Places an object as told: in, on, under, next to, behind, in front of.", { selector: ".syllabus-entry-description" })
      ).closest(".syllabus-entry");
      expect(row).toHaveClass("syllabus-entry-highlighted");
    });

    it("(a) opens the Activity tab at the URL's own :grade param for the grade-and-topic-scoped activity route", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink("/en/mathematics/P/geometry/baseline-shapes/activities/baseline-shape-recognition");

      expect(screen.getByRole("button", { name: "Activity" })).toHaveClass("active");
      const button = await screen.findByRole("button", { name: /Shape Recognition/ });
      expect(button).toHaveClass("activity-standalone-button-highlighted");
    });

    it("(a) lands on Grade 1 (not the default P grade) when the URL's own :grade param says G1", async () => {
      createChildProfile(window.localStorage, "Alex");
      // math.addition.mental ("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.") is a G1-tier row — a new child
      // with no school grade would otherwise default to "P"; the grade-scoped URL overrides that
      // default via the param alone, its slug being the competency id's last segment, "mental".
      renderAtDeepLink("/en/mathematics/G1/add-subtract/mental");

      expect(
        await screen.findByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" }),
      ).toBeInTheDocument();
    });

    it("(b) the old flat and grade-scoped syllabus URLs are gone: not-found, no redirect", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink("/en/mathematics/baseline-shapes.html");
      expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
      cleanup();

      renderAtDeepLink("/en/mathematics/P/syllabus/baseline-shapes.html");
      expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Syllabus" })).not.toBeInTheDocument();
    });

    it("a skill's own activities page lists that skill's activities", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink("/en/mathematics/p/geometry/baseline-shapes/activities");

      expect(screen.getByRole("button", { name: "Activity" })).toHaveClass("active");
      expect(await screen.findByRole("button", { name: /Shape Recognition/ })).toBeInTheDocument();
    });

    it("falls back to the default grade overview for a route with an unrecognized :grade value, without crashing", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink("/en/mathematics/not-a-real-grade/geometry/baseline-shapes");

      expect(await screen.findByRole("link", { name: /Geometry/ })).toBeInTheDocument();
    });
  });

  // someimprovements.md (#8b): clickable titles linking to each item's own deep-link page.
  describe("clickable titles (someimprovements.md #8b)", () => {
    it("links a syllabus row's title to its own /:id/:grade/:topic/:slug page", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAt("/en/mathematics/p/geometry");

      const link = await screen.findByRole("link", { name: /Move by direction words/ });
      expect(link).toHaveAttribute("href", "/en/mathematics/p/geometry/movement");
    });

    it("gives each Activity-tab tile a corner link to its own /:grade/:topic/:skill/activities/:key page", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/en/mathematics/p/geometry");
      await user.click(screen.getByRole("button", { name: "Activity" }));

      const link = await screen.findByRole("link", { name: /Shape Recognition/ });
      expect(link).toHaveAttribute(
        "href",
        "/en/mathematics/p/geometry/baseline-shapes/activities/baseline-shape-recognition",
      );
      // The tile itself is a separate element that still starts a session on click (#11) — the
      // link doesn't replace or wrap it.
      expect(screen.getByRole("button", { name: /Shape Recognition/ })).toBeInTheDocument();
    });
  });
});
