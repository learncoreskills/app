import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChildProfile } from "@learncoreskills/profiles";

import { App } from "./App.js";
import { ProfilesProvider } from "./hooks/useProfiles.js";
import { SubjectPracticePage } from "./components/SubjectPracticePage.js";
import { resetSubjectLoaderForTests } from "./domain/session/subjectLoader.js";

beforeEach(() => {
  window.localStorage.clear();
});

/** Navigates from the home page to the Mathematics subject page, where the activity tab lives (022-home-subjects-navigation). */
async function goToMathematics(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.click(screen.getByRole("link", { name: "Mathematics" }));
}

/** Opens a Mathematics topic from the grade overview by clicking its tile (the topics load with the
 *  mathematics module, so the tile appears asynchronously). */
async function openTopic(user: ReturnType<typeof userEvent.setup>, name: string): Promise<void> {
  await user.click(await screen.findByRole("link", { name: new RegExp(name) }, { timeout: 100000 }));
}

describe("App", () => {
  it("prompts for a first child profile when none exist, with no payment prompt", async () => {
    render(<App />);
    // SwitchKidCard is always visible inline on the home page (menu-restructure amendment).
    expect(screen.getByLabelText("Child's name")).toBeInTheDocument();
    // 040-homepage-firstvisit-content adds a truthful "it's free, no payment required" statement
    // (HomeIntro's own free-statement element) — this guard is scoped to exclude that element so
    // it still catches an actual upsell/paywall prompt appearing anywhere else on the page.
    // The sync note (future optional cross-device sync fee) is the other allowed pricing mention.
    const allowedEls = [
      document.querySelector(".home-intro-free-statement"),
      document.querySelector(".home-intro-sync-note"),
    ];
    for (const el of screen.queryAllByText(/pay|upgrade|subscri|premium|fee|\$/i)) {
      expect(allowedEls.some((allowed) => el === allowed || allowed?.contains(el))).toBe(true);
    }
    expect(screen.queryByText(/Tier/)).not.toBeInTheDocument();
  });

  it("shows HomeIntro's explanatory content when no child profile is active (040-homepage-firstvisit-content FR-001/FR-002)", () => {
    render(<App />);
    expect(
      screen.getByText("Free practice for every core skill before middle school"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("It's completely free — no signup and no payment required."),
    ).toBeInTheDocument();
  });

  it("hides HomeIntro and leaves SubjectsList unchanged once a child profile is active (040-homepage-firstvisit-content FR-007)", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    await waitFor(() => expect(screen.getByRole("link", { name: "Mathematics" })).toBeInTheDocument());
    expect(
      screen.queryByText("Free practice for every core skill before middle school"),
    ).not.toBeInTheDocument();
  });

  it("shows a Documentation link even before any child profile exists (FR-011)", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Toggle menu" }));
    expect(screen.getByRole("link", { name: "Documentation" })).toHaveAttribute("href", "/en/docs");
  });

  it("shows a Parent Area link that navigates to /parent, and back again", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Toggle menu" }));
    await user.click(screen.getByRole("link", { name: "Parent Area" }));
    // The breadcrumb's "Home" and current-page segment are each their own <Link> (clickable
    // breadcrumb, someimprovements.md follow-up to #4), so the text is split across elements —
    // match on the container's combined textContent instead of an exact getByText string.
    expect(
      document.querySelector(".app-nav-current-page")?.textContent,
    ).toBe("Home | Parent Area");

    // Return to "/" so BrowserRouter's shared history doesn't leak into later tests in this file.
    // Now on /parent, the breadcrumb itself has its own "Home" link alongside the menu's, so pick
    // the menu's one explicitly (it's last in DOM order, inside .app-nav-menu-panel).
    await user.click(screen.getByRole("button", { name: "Toggle menu" }));
    await user.click(screen.getAllByRole("link", { name: "Home" }).at(-1)!);
    // After going back to home, the (always-visible) switch-kid form should be visible again
    expect(screen.getByLabelText("Child's name")).toBeInTheDocument();
  });

  it("runs a full session end to end and marks the competency Passed on the Syllabus (024-syllabus-competency-score)", async () => {
    const user = userEvent.setup();
    render(<App />);

    // SwitchKidCard is always visible inline on the home page.
    await user.type(screen.getByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    // Wait for Alex to appear as the active child in the nav bar (SwitchKidCard on Home also
    // shows "Alex" once created, so this is scoped to AppNav's own child-name element).
    await waitFor(
      () => expect(screen.getByText("Alex", { selector: ".app-nav-child-name" })).toBeInTheDocument(),
      { timeout: 100000 },
    );

    // Wait for the subjects list to appear
    await waitFor(() => expect(screen.getByRole("link", { name: "Mathematics" })).toBeInTheDocument(), { timeout: 100000 });
    await goToMathematics(user);

    // Before any attempt, Addition is listed as "Not yet" on the Grade 1 Add & subtract syllabus (a
    // new child with no school grade set starts at "P"'s topic overview, so advance one grade
    // first, then open the topic).
    await user.click(screen.getByRole("button", { name: /Next grade/ }));
    await openTopic(user, "Add & subtract");
    const additionRowBefore = screen
      .getByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" })
      .closest<HTMLElement>(".syllabus-entry")!;
    expect(within(additionRowBefore).getByText("Not yet")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Activity" }));

    // Answer every question correctly across two 10-question sessions (read the operands off the
    // DOM) so the outcome is deterministic: 20/20 correct at Grade 1 crosses the new
    // FAST_PASS_ATTEMPTS floor (024-syllabus-competency-score FR-004, 20 attempts minimum) at
    // >=80%, a "strong" result that moves Addition's derived current grade up to Grade 2 for the
    // next session — with zero attempts recorded yet at that new grade, the tag now shows the
    // *new* grade alongside a "not enough attempts yet" score, not a percentage carried over from
    // Grade 1.
    for (let session = 0; session < 2; session++) {
      await user.click(screen.getByRole("button", { name: "Addition" }));
      expect(await screen.findByText("Question 1 of 10", {}, { timeout: 100000 })).toBeInTheDocument();

      for (let i = 0; i < 10; i++) {
        const equation = (await screen.findByText(/\+.*=/, { selector: ":not(a)" }, { timeout: 100000 })).textContent ?? "";
        const digits = equation.match(/\d+/g)!.map(Number);
        const sum = digits[0]! + digits[1]!;
        await user.type(screen.getByLabelText("answer"), String(sum));
        await user.click(screen.getByRole("button", { name: "Submit" }));
        if (i < 9) {
          await waitFor(
            () => expect(screen.getByText(`Question ${i + 2} of 10`)).toBeInTheDocument(),
            { timeout: 10000 },
          );
        }
      }

      await waitFor(
        () => expect(screen.getByRole("button", { name: "Addition" })).toBeInTheDocument(),
        { timeout: 10000 },
      );
    }

    // 20/20 correct at Grade 1 crosses the FAST_PASS_ATTEMPTS floor (024-syllabus-competency-score
    // FR-004, 20 attempts minimum) at >=80%, so Addition now shows Passed on the Grade 1 syllabus.
    // Grade and topic selection are shared across tabs (someimprovements.md #7), so it's still at
    // Grade 1 Add & subtract from earlier — no extra navigation needed here.
    await user.click(screen.getByRole("button", { name: "Syllabus" }));
    const additionRowAfter = screen
      .getByText("Adds and subtracts within 20 using strategies (count on, make ten, doubles, near doubles); fluent within 10.", { selector: ".syllabus-entry-description" })
      .closest<HTMLElement>(".syllabus-entry")!;
    expect(within(additionRowAfter).getByText("Passed")).toBeInTheDocument();
  }, 240000);

  it("lets a child with existing Grade 1 mastery immediately start a baseline module, and vice versa (017 FR-006/SC-005)", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    // Wait for the subjects list to appear
    await waitFor(() => expect(screen.getByRole("link", { name: "Mathematics" })).toBeInTheDocument(), { timeout: 100000 });

    // Build real Grade 1 addition mastery first. A new child with no school grade opens at the
    // lowest available grade ("P") — Addition (Grade 1, Add & subtract) is one "Next grade" away.
    await goToMathematics(user);
    await user.click(screen.getByRole("button", { name: /Next grade/ }));
    await openTopic(user, "Add & subtract");
    await user.click(screen.getByRole("button", { name: "Activity" }));
    await user.click(await screen.findByRole("button", { name: "Addition" }));
    for (let i = 0; i < 10; i++) {
      const equation = (await screen.findByText(/\+.*=/, { selector: ":not(a)" }, { timeout: 100000 })).textContent ?? "";
      const digits = equation.match(/\d+/g)!.map(Number);
      const sum = digits[0]! + digits[1]!;
      await user.type(screen.getByLabelText("answer"), String(sum));
      await user.click(screen.getByRole("button", { name: "Submit" }));
      if (i < 9) {
        await waitFor(
          () => expect(screen.getByText(`Question ${i + 2} of 10`)).toBeInTheDocument(),
          { timeout: 10000 },
        );
      }
    }
    await waitFor(
      () => expect(screen.getByRole("button", { name: "Addition" })).toBeInTheDocument(),
      { timeout: 10000 },
    );

    // With that Grade 1 mastery now recorded, a baseline module ("P" tier) must still be
    // immediately selectable and startable — no prerequisite-completion step, no lock, no extra
    // screen. Grade selection drives the Activity tab, so browse back to "P" and to the Geometry
    // topic (where Shape Recognition lives) first.
    await user.click(screen.getByRole("button", { name: /Previous grade/ }));
    await user.click(screen.getByRole("link", { name: /Pre-school baseline/ }));
    await openTopic(user, "Geometry");
    await user.click(screen.getByRole("button", { name: "Activity" }));
    await user.click(await screen.findByRole("button", { name: "Shape Recognition" }));
    expect(await screen.findByText("Question 1 of 10", {}, { timeout: 100000 })).toBeInTheDocument();
    // A choice-kind question renders tappable options, not the numeric keypad used above.
    expect(screen.queryByLabelText("answer")).not.toBeInTheDocument();

    for (let i = 0; i < 10; i++) {
      // Scoped to the answer-options group so only its buttons are picked up here.
      const optionsGroup = screen.getByRole("group", { name: "answer options" });
      const optionButtons = within(optionsGroup).getAllByRole("button");
      await user.click(optionButtons[0]!);
      if (i < 9) {
        await waitFor(
          () => expect(screen.getByText(`Question ${i + 2} of 10`)).toBeInTheDocument(),
          { timeout: 10000 },
        );
      }
    }

    // Symmetrically: with baseline mastery now also recorded, Grade 1 addition is, still,
    // immediately selectable too (it never became unavailable in the first place).
    await waitFor(
      () => expect(screen.getByRole("button", { name: "Shape Recognition" })).toBeInTheDocument(),
      { timeout: 10000 },
    );
    await user.click(screen.getByRole("button", { name: /Next grade/ }));
    await user.click(screen.getByRole("link", { name: /Grade 1/ }));
    await openTopic(user, "Add & subtract");
    await user.click(screen.getByRole("button", { name: "Activity" }));
    expect(await screen.findByRole("button", { name: "Addition" })).not.toBeDisabled();
  }, 240000);

  it("keeps two children's mastery fully separate when switching", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    // Wait for Alex to appear as the active child before adding Sam.
    await waitFor(() =>
      expect(screen.getByText("Alex", { selector: ".app-nav-child-name" })).toBeInTheDocument(),
    );

    // someimprovements.md #14: once a kid is active, SwitchKidCard is hidden until the nav's
    // "Switch kid" link is clicked (its #switch-kid hash) — reveal it again before adding Sam.
    await user.click(screen.getByRole("link", { name: /Alex/ }));
    await user.type(screen.getByLabelText("Child's name"), "Sam");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    // Alex is active (auto-activated first); switch to Sam and back — neither has practiced
    // anything, so neither shows any mastery tag (spec.md FR-011; the progress readout always shows, at 0%), in either direction.
    await user.click(screen.getByRole("button", { name: "Switch to Sam" }));
    expect(screen.queryByText(/[1-9]d*s?%|not enough attempts/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Switch to Alex" }));
    expect(screen.queryByText(/[1-9]d*s?%|not enough attempts/i)).not.toBeInTheDocument();
  });

  it("shows the subjects list only once a child is active, and navigates to Mathematics's own page (022-home-subjects-navigation)", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.queryByRole("link", { name: "Mathematics" })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    // Wait for the subjects list to appear
    await waitFor(() => expect(screen.getByRole("link", { name: "Mathematics" })).toBeInTheDocument(), { timeout: 100000 });
    expect(screen.queryByRole("button", { name: "Addition" })).not.toBeInTheDocument();

    await goToMathematics(user);
    // Mathematics's page opens on the grade's topic overview — a topic's Syllabus tab, then its
    // Activity tab (renamed from Practice), is reached from there.
    expect(screen.queryByRole("button", { name: "Addition" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Next grade/ }));
    await openTopic(user, "Add & subtract");
    await user.click(screen.getByRole("button", { name: "Activity" }));
    expect(await screen.findByRole("button", { name: "Addition" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Child's name")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Toggle menu" }));
    // Two "Home" links exist here (breadcrumb + menu) — pick the menu's one explicitly (last in
    // DOM order, inside .app-nav-menu-panel).
    await user.click(screen.getAllByRole("link", { name: "Home" }).at(-1)!);
    expect(screen.getByRole("link", { name: "Mathematics" })).toBeInTheDocument();
  });

  describe("shell renders independently of any subject data (029-independent-deployment, T024)", () => {
    // No import-time dependency on packages/exercises/* remains after T015/T017 — this suite
    // proves it by resetting the runtime subject loader to "nothing loaded" and confirming the
    // framework shell's own routes (navigation, profile/child switching, parent area) still
    // render and are usable, independent of any subject.
    beforeEach(() => {
      resetSubjectLoaderForTests();
    });

    afterEach(() => {
      resetSubjectLoaderForTests();
    });

    it("renders navigation and profile switching with no subject loaded", async () => {
      const user = userEvent.setup();
      render(<App />);

      expect(screen.getByRole("button", { name: "Toggle menu" })).toBeInTheDocument();

      expect(screen.getByLabelText("Child's name")).toBeInTheDocument();
      await user.type(screen.getByLabelText("Child's name"), "Alex");
      await user.click(screen.getByRole("button", { name: "Add child" }));

      await waitFor(() =>
        expect(screen.getByText("Alex", { selector: ".app-nav-child-name" })).toBeInTheDocument(),
      );
    });

    it("renders the Parent Area route with no subject loaded", async () => {
      const user = userEvent.setup();
      render(<App />);

      await user.click(screen.getByRole("button", { name: "Toggle menu" }));
      await user.click(screen.getByRole("link", { name: "Parent Area" }));
      // See the other "Parent Area" test above: breadcrumb text is split across two <Link>s.
      expect(
        document.querySelector(".app-nav-current-page")?.textContent,
      ).toBe("Home | Parent Area");
    });
  });
});

/** 027-seo-optimization: contracts/language-routing.contract.md's Test Expectations — a minimal
 *  route tree exercising SubjectPracticePage directly under both `:lang` values, without needing a
 *  full child-creation flow through <App/> for each case. */
function renderSubjectAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/:lang/:subjectId" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade/activity" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade/:topic" element={<SubjectPracticePage />} />
          <Route path="/:lang/:subjectId/:grade/:topic/activity" element={<SubjectPracticePage />} />
          <Route
            path="/:lang/:subjectId/:grade/:topic/syllabus/:itemSlug.html"
            element={<SubjectPracticePage />}
          />
          <Route
            path="/:lang/:subjectId/:grade/:topic/activity/:activitySlug.html"
            element={<SubjectPracticePage />}
          />
        </Routes>
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

describe("existing URLs still resolve after the independent-deployment restructure (029-independent-deployment T058, SC-006)", () => {
  const BLOG_ENTRIES = [
    {
      id: "kicking-off-the-project",
      date: "2026-09-12",
      title: "Day 1: kicking off",
      summary: "We started building today.",
      contentUrl: "kicking-off-the-project.md",
    },
  ];
  const DOCS_ENTRIES = [
    { id: "product-vision", title: "Primary Learning Platform", contentUrl: "product-vision.md" },
  ];

  function stubContentFetch(): void {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === "/blog/index.json") {
          return {
            ok: true,
            status: 200,
            json: async () => ({ entries: BLOG_ENTRIES, generatedAt: new Date().toISOString() }),
          } as Response;
        }
        if (url === "/blog/kicking-off-the-project.md") {
          return { ok: true, status: 200, text: async () => "# Day 1: kicking off\n\nBody.\n" } as Response;
        }
        if (url === "/docs/index.json") {
          return {
            ok: true,
            status: 200,
            json: async () => ({ entries: DOCS_ENTRIES, generatedAt: new Date().toISOString() }),
          } as Response;
        }
        if (url === "/docs/product-vision.md") {
          return { ok: true, status: 200, text: async () => "# Primary Learning Platform\n\nBody.\n" } as Response;
        }
        return { ok: false, status: 404, text: async () => "" } as Response;
      }),
    );
  }

  beforeEach(() => {
    window.localStorage.clear();
    stubContentFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function renderAppAt(path: string) {
    window.history.pushState({}, "", path);
    return render(<App />);
  }

  it.each(["en", "fr"] as const)(
    "resolves a subject practice route at /%s/mathematics",
    async (lang) => {
      createChildProfile(window.localStorage, "Alex");
      renderAppAt(`/${lang}/mathematics`);

      // /:lang/mathematics redirects to the default grade's topic overview.
      expect(
        await screen.findByRole("link", { name: lang === "en" ? /Numbers/ : /Nombres/ }, { timeout: 10000 }),
      ).toBeInTheDocument();
    },
  );

  it.each(["en", "fr"] as const)(
    "resolves a specific blog post route at /%s/blog/:id",
    async (lang) => {
      renderAppAt(`/${lang}/blog/kicking-off-the-project`);

      expect(
        await screen.findByRole("heading", { name: /day 1: kicking off/i }),
      ).toBeInTheDocument();
    },
  );

  it.each(["en", "fr"] as const)(
    "resolves a specific docs page route at /%s/docs/:id",
    async (lang) => {
      renderAppAt(`/${lang}/docs/product-vision`);

      expect(
        await screen.findByRole("heading", { name: /primary learning platform/i }),
      ).toBeInTheDocument();
    },
  );

  it.each(["en", "fr"] as const)("resolves the parent-area route at /%s/parent", async (lang) => {
    createChildProfile(window.localStorage, "Alex");
    renderAppAt(`/${lang}/parent`);

    await waitFor(() =>
      expect(document.querySelector(".app-nav-current-page")).toBeInTheDocument(),
    );
  });

  it("redirects the bare legacy blog-post path (/blog/:id) to its preferred-language equivalent (FR-012)", async () => {
    renderAppAt("/blog/kicking-off-the-project");

    await waitFor(() => expect(window.location.pathname).toBe("/en/blog/kicking-off-the-project"));
    expect(
      await screen.findByRole("heading", { name: /day 1: kicking off/i }),
    ).toBeInTheDocument();
  });

  it("redirects the bare legacy docs path (/docs/:id) to its preferred-language equivalent (FR-012)", async () => {
    renderAppAt("/docs/product-vision");

    await waitFor(() => expect(window.location.pathname).toBe("/en/docs/product-vision"));
    expect(
      await screen.findByRole("heading", { name: /primary learning platform/i }),
    ).toBeInTheDocument();
  });
});

describe("URL-based language routing (027-seo-optimization)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    createChildProfile(window.localStorage, "Alex");
  });

  it("renders SubjectPracticePage at both /en/mathematics and /fr/mathematics", async () => {
    const en = renderSubjectAt("/en/mathematics");
    expect(await screen.findByRole("link", { name: /Numbers/ }, { timeout: 10000 })).toBeInTheDocument();
    en.unmount();

    // 028-french-localization: the topic names are genuinely translated ("Nombres"), superseding
    // this test's original 027-era assumption that French reused the English labels verbatim.
    renderSubjectAt("/fr/mathematics");
    expect(await screen.findByRole("link", { name: /Nombres/ }, { timeout: 10000 })).toBeInTheDocument();
  });

  it("renders /fr/mathematics successfully with its chrome text now in French (028-french-localization; no 404, spec Edge Case)", async () => {
    renderSubjectAt("/fr/mathematics");
    expect(screen.queryByText(/couldn't be found/i)).not.toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /Nombres/ }, { timeout: 10000 })).toBeInTheDocument();
  });

  // 047-flatten-subject-urls: the bare `/subjects/:subjectId` redirect route this test covered is
  // deleted by T004 (FR-006 — the old shape must not redirect); replacement not-found coverage is
  // the it.each below (US3/T023).
});

describe("old subjects-shaped URLs 404 cleanly (047-flatten-subject-urls US3, FR-006)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it.each([
    ["/en/subjects/mathematics", "Page not found"],
    ["/en/subjects/mathematics/3/syllabus/some-item.html", "Page not found"],
    ["/en/subjects/mathematics/activities/some-activity.html", "Page not found"],
    ["/fr/subjects/mathematics", "Page introuvable"],
  ] as const)("renders NotFoundPage for %s with no redirect", async (path, heading) => {
    window.history.pushState({}, "", path);
    render(<App />);

    expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument();
    expect(window.location.pathname).toBe(path);
  });
});
