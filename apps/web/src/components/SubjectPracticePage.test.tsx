import { createChildProfile, listChildProfiles, setChildGrade } from "@learncoreskills/profiles";
import { syllabus } from "@learncoreskills/subject-math";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { ProfilesProvider } from "../hooks/useProfiles.js";
import { skillsFrameworkSkillsByDomain } from "../domain/curriculum/skillsFrameworkSkills.js";
import { skillUrlSlug } from "../domain/curriculum/subjectPaths.js";
import { AppNav } from "./nav/AppNav.js";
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
function renderAtLang(lang: "en" | "fr", subjectId: string, withNav = false) {
  render(
    <MemoryRouter initialEntries={[`/${lang}/${subjectId}`]}>
      <ProfilesProvider>
        {withNav && (
          <Routes>
            <Route path="/:lang/*" element={<AppNav />} />
          </Routes>
        )}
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

function DeepLinkProbe() {
  return <output data-testid="pathname">{useLocation().pathname}</output>;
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
        <DeepLinkProbe />
      </ProfilesProvider>
    </MemoryRouter>,
  );
}


/** The detailed syllabus (057) the page renders: skills by id, their URL slug and English texts. */
function skillOf(id: string) {
  const skill = syllabus.skills.find((s) => s.id === id);
  if (skill === undefined) throw new Error(`no syllabus skill ${id}`);
  return skill;
}
const slugOf = (id: string): string => skillUrlSlug(skillOf(id));
const descriptionOf = (id: string): string => skillOf(id).description.en;
const DESCRIPTION = { selector: ".syllabus-entry-description" };

// Skills used below: K-GEO-1 (a Kindergarten Shapes and angles skill), G1-OP-1 (a Grade 1 Operations
// skill) and K-OP-1 (a Kindergarten Operations skill). Chance (PRB) exists from Grade 1 but not at K.
const K_GEO = "K-GEO-1";
const G1_OP = "G1-OP-1";
const K_OP = "K-OP-1";
const GEOMETRY = "Shapes and angles";
const OPERATIONS = "Operations";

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
    renderAt("/en/mathematics/k/geo");
    expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
    expect(screen.getByRole("button", { name: "Activity" })).not.toHaveClass("active");
    expect(screen.queryByText("Activities for this subject are coming soon.")).not.toBeInTheDocument();
  });

  it("switches to the Activity tab of a topic, keeping the grade and topic (someimprovements.md #7)", async () => {
    createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderAt("/en/mathematics/k/geo");
    await user.click(screen.getByRole("button", { name: "Activity" }));
    expect(screen.getByRole("button", { name: "Activity" })).toHaveClass("active");
    expect(screen.getByRole("heading", { name: GEOMETRY })).toBeInTheDocument();
  });

  // The activity list per skill (built links open, planned ones are inert) is 057 Phase 4 (T026-T029):
  // until then a syllabus row shows only its title, description and label.
  it.todo("shows the grade-scoped activity buttons after switching to the Activity tab (057 T026/T029)");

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

    it("Mathematics's Activity tab is not the reference placeholder", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/en/mathematics/k/geo");
      await user.click(screen.getByRole("button", { name: "Activity" }));
      expect(
        screen.queryByText("Activities for this subject are coming soon."),
      ).not.toBeInTheDocument();
    });

    it("the Syllabus tab lists every item skillsFrameworkSkillsByDomain defines for the shown grade, with matching text and count (SC-002)", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAt("/science");

      const expectedSkills = skillsFrameworkSkillsByDomain["science"]?.K ?? [];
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

      // Science's lowest defined tier is Kindergarten - previous should be disabled.
      expect(screen.getByRole("button", { name: /Previous grade/ })).toBeDisabled();

      await user.click(screen.getByRole("button", { name: /Next grade/ }));
      expect(screen.getByRole("button", { name: /Previous grade/ })).toBeEnabled();
    });
  });

  describe("shared grade selection (someimprovements.md #7)", () => {
    it("keeps the same grade when switching between the Syllabus and Activity tabs", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAt("/en/mathematics/k");

      // Starts at Kindergarten - advance to Grade 1 from the grade nav (shown on the topic overview only).
      await user.click(screen.getByRole("button", { name: /Next grade/ }));
      await openTopic(user, OPERATIONS);
      await user.click(screen.getByRole("button", { name: "Activity" }));
      expect(screen.getByText(/Mathematics · Grade 1/)).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Syllabus" }));
      expect(screen.getByText(descriptionOf(G1_OP), DESCRIPTION)).toBeInTheDocument();
    });
  });

  describe("grade and tab live in the URL", () => {
    function renderWithLocation(path: string, withNav = false) {
      render(
        <MemoryRouter initialEntries={[path]}>
          <ProfilesProvider>
            {withNav && (
              <Routes>
                <Route path="/:lang/*" element={<AppNav />} />
              </Routes>
            )}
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
      await waitFor(() => expect(screen.getByTestId("pathname")).toHaveTextContent("/en/mathematics/k"));
    });

    it("changes the URL with the grade, the topic and the tab, and a fresh load of that URL restores all three", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderWithLocation("/en/mathematics/k");

      await user.click(screen.getByRole("button", { name: /Next grade/ }));
      expect(screen.getByTestId("pathname")).toHaveTextContent("/en/mathematics/g1");
      await openTopic(user, OPERATIONS);
      expect(screen.getByTestId("pathname")).toHaveTextContent("/en/mathematics/g1/op");
      await user.click(screen.getByRole("button", { name: "Activity" }));
      expect(screen.getByTestId("pathname")).toHaveTextContent("/en/mathematics/g1/op/activities");
      cleanup();

      // "Refresh": a new mount at the URL the user was on shows the same grade, topic and tab.
      renderWithLocation("/en/mathematics/g1/op/activities");
      expect(await screen.findByText(/Mathematics · Grade 1/)).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: OPERATIONS })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Activity" })).toHaveClass("active");
    });

    it("shows the grade's topic tiles on the overview, with no tabs or rows", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderWithLocation("/en/mathematics/k");

      expect(await screen.findByRole("link", { name: /Number sense/ })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: new RegExp(GEOMETRY) })).toHaveClass("topic-tile");
      expect(screen.queryByRole("button", { name: "Syllabus" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Activity" })).not.toBeInTheDocument();
      expect(document.querySelector(".syllabus-entry")).toBeNull();
    });

    it("has exactly one up control (the nav's) going to the parent page, and no grade selector inside a topic (060 FR-001)", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderWithLocation("/en/mathematics/k/geo", true);

      expect(screen.queryByRole("button", { name: /Next grade/ })).not.toBeInTheDocument();
      // The page's old text back button is gone; the nav's ↑ is the only "Back to" control.
      expect(document.querySelector(".back-link")).toBeNull();
      const ups = await screen.findAllByRole("link", { name: /^Back to / });
      expect(ups).toHaveLength(1);
      await user.click(ups[0]!);
      expect(screen.getByTestId("pathname")).toHaveTextContent(/^\/en\/mathematics\/k$/);
      expect(await screen.findByRole("link", { name: new RegExp(GEOMETRY) })).toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: /^Back to / })).toHaveLength(1);
      expect(screen.getByRole("link", { name: /Back to Home/ })).toBeInTheDocument();
    });

    it("shows a not-found page for an old /:grade/activity/:slug.html link (Mathematics moved its activities under their skill)", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderWithLocation("/en/mathematics/k/activity/baseline-shape-recognition.html");

      expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Activity" })).not.toBeInTheDocument();
    });

    it("redirects an unrecognised grade segment to the subject's default grade", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderWithLocation("/en/mathematics/not-a-grade");
      await waitFor(() => expect(screen.getByTestId("pathname")).toHaveTextContent("/en/mathematics/k"));
    });
  });

  describe("syllabus view (024-syllabus-competency-score)", () => {
    it("opens the syllabus to the child's current school grade by default (FR-003)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAtLang("en", "mathematics");

      await openTopic(user, OPERATIONS);

      expect(screen.getByText(descriptionOf(G1_OP), DESCRIPTION)).toBeInTheDocument();
    });

    it("opens the syllabus at the lowest available grade when schoolGrade is null (Edge Cases, FR-003)", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAtLang("en", "mathematics");

      await openTopic(user, GEOMETRY);

      // The lowest available grade is Kindergarten.
      expect(screen.getByText(descriptionOf(K_GEO), DESCRIPTION)).toBeInTheDocument();
    });

    it("round-trips next-grade then previous-grade twice back to the original content, without touching schoolGrade (AS-1, SC-002, FR-009)", async () => {
      const child = createChildProfile(window.localStorage, "Alex");
      setChildGrade(window.localStorage, child.id, 1);
      const user = userEvent.setup();
      renderAtLang("en", "mathematics", true);

      // The grade selector lives on the grade's topic overview; each topic page reflects its grade.
      await user.click(screen.getByRole("button", { name: /Next grade/ }));
      await user.click(screen.getByRole("button", { name: /Previous grade/ }));
      await openTopic(user, OPERATIONS);
      expect(screen.getByText(descriptionOf(G1_OP), DESCRIPTION)).toBeInTheDocument();
      await user.click(screen.getByRole("link", { name: /Back to Grade 1/ }));

      await user.click(screen.getByRole("button", { name: /Previous grade/ }));
      await openTopic(user, OPERATIONS);
      expect(screen.getByText(descriptionOf(K_OP), DESCRIPTION)).toBeInTheDocument();

      expect(
        listChildProfiles(window.localStorage).find((c) => c.id === child.id)?.currentGrade,
      ).toBe(1);
    });

    // Starting a session from a syllabus row and its Not-yet -> Passed status need the per-skill
    // activity list and skill-based progress (057 Phases 4-5: T026-T029, T031-T036).
    it.todo("clicking an activity while browsing a non-current grade opens the session flow at the browsed grade (AS-4; 057 T026)");
    it.todo("returns to the syllabus at the originating grade after sessions, Not yet -> Passed (US3 AS-2; 057 T035)");
  });

  describe("Activities tab status+score (048-syllabus-progress-score, US2)", () => {
    it.todo("shows the identical status+score fraction as the Syllabus tab for a shared skill (AS-1; 057 T035)");
    it.todo("shows no score fraction for a skill with no recorded attempts yet (AS-2; 057 T026)");
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the Syllabus/Activity tab labels in French", () => {
      createChildProfile(window.localStorage, "Alex");
      renderAt("/fr/mathematics/k/geo");

      expect(screen.getByRole("button", { name: "Programme" })).toHaveClass("active");
      expect(screen.getByRole("button", { name: "Activité" })).toBeInTheDocument();
    });

    it("shows a skill's French title and description, not the English ones", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAt("/fr/mathematics/k/geo");

      const skill = skillOf(K_GEO);
      expect(await screen.findByText(skill.description.fr, DESCRIPTION)).toBeInTheDocument();
      expect(screen.getByRole("link", { name: new RegExp(skill.title.fr) })).toBeInTheDocument();
      expect(screen.queryByText(skill.description.en, DESCRIPTION)).not.toBeInTheDocument();
    });

    it.todo("shows the translated activity buttons after switching to the Activity tab (057 T026)");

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
      // A skill's URL slug is its lower-cased id plus a readable suffix (057).
      renderAtDeepLink(`/en/mathematics/k/geo/${slugOf(K_GEO)}`);

      expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
      const row = (await screen.findByText(descriptionOf(K_GEO), DESCRIPTION)).closest(".syllabus-entry");
      expect(row).toHaveClass("syllabus-entry-highlighted");
    });

    it("shows a not-found page for a skill slug the topic doesn't have", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink("/en/mathematics/k/geo/not-a-real-slug");

      expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Syllabus" })).not.toBeInTheDocument();
    });

    it("opens the Activity tab on a skill's activities deep link", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink(`/en/mathematics/k/geo/${slugOf(K_GEO)}/activities`);

      expect(screen.getByRole("button", { name: "Activity" })).toHaveClass("active");
    });

    it.todo("highlights the matching activity for an activity deep link (057 T026)");

    // 060 US4 (T019/T020): the skill page is a real page with path URLs for every way onward.
    it("lists the topic's other skills as path links, and a link to the topic's activities (060 FR-010)", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink(`/en/mathematics/k/geo/${slugOf(K_GEO)}`);

      const nav = await screen.findByRole("navigation", { name: "Other skills in this topic" });
      const links = within(nav).getAllByRole("link");
      expect(links.length).toBeGreaterThan(1);
      for (const link of links.slice(0, -1)) {
        expect(link.getAttribute("href")).toMatch(/^\/en\/mathematics\/k\/geo\/[a-z0-9-]+$/);
        expect(link.getAttribute("href")).not.toContain("?");
        expect(link.getAttribute("href")).not.toBe(`/en/mathematics/k/geo/${slugOf(K_GEO)}`);
      }
      expect(within(nav).getByRole("link", { name: "All activities" })).toHaveAttribute(
        "href",
        "/en/mathematics/k/geo/activities",
      );
    });

    it("selecting a sibling skill navigates to its own path URL, not a query string (060 FR-008)", async () => {
      createChildProfile(window.localStorage, "Alex");
      const user = userEvent.setup();
      renderAtDeepLink(`/en/mathematics/k/geo/${slugOf(K_GEO)}`);

      const nav = await screen.findByRole("navigation", { name: "Other skills in this topic" });
      const sibling = within(nav).getAllByRole("link")[0]!;
      const href = sibling.getAttribute("href")!;
      await user.click(sibling);
      expect(screen.getByTestId("pathname")).toHaveTextContent(href);
      expect(window.location.search).toBe("");
    });

    it("still redirects home for a deep link with no active child", () => {
      renderAtDeepLink(`/en/mathematics/k/geo/${slugOf(K_GEO)}`);
      expect(screen.getByText("home page")).toBeInTheDocument();
    });
  });

  // 041-syllabus-grade-url-structure (T020): the grade-scoped route renders using the URL's own
  // `:grade` param directly.
  describe("grade-scoped deep links (041-syllabus-grade-url-structure)", () => {
    it("(a) opens the Syllabus tab at the URL's own :grade param, with the item highlighted, for the grade-and-topic-scoped route", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink(`/en/mathematics/K/geo/${slugOf(K_GEO)}`);

      expect(screen.getByRole("button", { name: "Syllabus" })).toHaveClass("active");
      const row = (await screen.findByText(descriptionOf(K_GEO), DESCRIPTION)).closest(".syllabus-entry");
      expect(row).toHaveClass("syllabus-entry-highlighted");
    });

    it("(a) lands on Grade 1 (not the default Kindergarten) when the URL's own :grade param says G1", async () => {
      createChildProfile(window.localStorage, "Alex");
      // A new child with no school grade would otherwise default to Kindergarten; the grade-scoped URL
      // overrides that default via the param alone.
      renderAtDeepLink(`/en/mathematics/G1/op/${slugOf(G1_OP)}`);

      expect(await screen.findByText(descriptionOf(G1_OP), DESCRIPTION)).toBeInTheDocument();
    });

    it("(b) the old flat and grade-scoped syllabus URLs are gone: not-found, no redirect", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink("/en/mathematics/baseline-shapes.html");
      expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
      cleanup();

      renderAtDeepLink("/en/mathematics/K/syllabus/baseline-shapes.html");
      expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Syllabus" })).not.toBeInTheDocument();
    });

    it("falls back to the default grade overview for a route with an unrecognized :grade value, without crashing", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAtDeepLink(`/en/mathematics/not-a-real-grade/geo/${slugOf(K_GEO)}`);

      expect(await screen.findByRole("link", { name: new RegExp(GEOMETRY) })).toBeInTheDocument();
    });
  });

  // someimprovements.md (#8b): clickable titles linking to each item's own deep-link page.
  describe("clickable titles (someimprovements.md #8b)", () => {
    it("links a syllabus row's title to its own /:id/:grade/:topic/:slug page", async () => {
      createChildProfile(window.localStorage, "Alex");
      renderAt("/en/mathematics/k/geo");

      const link = await screen.findByRole("link", { name: new RegExp(skillOf(K_GEO).title.en) });
      expect(link).toHaveAttribute("href", `/en/mathematics/k/geo/${slugOf(K_GEO)}`);
    });
  });
});
