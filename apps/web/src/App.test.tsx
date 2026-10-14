import { render, screen, waitFor } from "@testing-library/react";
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
  await user.click(
    await screen.findByRole("link", { name: new RegExp(name) }, { timeout: 100000 }),
  );
}

/** True when `b` comes after `a` in document order. */
function follows(a: Element | null, b: Element | null): boolean {
  return Boolean(a && b && a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe("App", () => {
  it("prompts for a first child profile when none exist, with no payment prompt", async () => {
    render(<App />);
    // SwitchKidCard is always visible inline on the home page (menu-restructure amendment).
    expect(await screen.findByLabelText("Child's name")).toBeInTheDocument();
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

    await user.type(await screen.findByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Mathematics" })).toBeInTheDocument(),
    );
    expect(
      screen.queryByText("Free practice for every core skill before middle school"),
    ).not.toBeInTheDocument();
  });

  it("puts the picker first, then intro and marketing, then BuildInfo, with no kid (061 US2)", () => {
    const { container } = render(<App />);
    const picker = container.querySelector("#switch-kid");
    const intro = container.querySelector(".home-intro-free-statement");
    const marketing = container.querySelector(".list-intro");
    const build = container.querySelector(".build-info");
    expect(picker && intro && marketing && build).toBeTruthy();
    expect(follows(picker, intro)).toBe(true);
    expect(follows(picker, marketing)).toBe(true);
    expect(follows(marketing, build)).toBe(true);
  });

  it("keeps subjects before marketing, and marketing before BuildInfo, with an active kid (061 US2)", async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.type(await screen.findByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));
    const link = await screen.findByRole("link", { name: "Mathematics" });
    const picker = container.querySelector("#switch-kid");
    const marketing = container.querySelector(".list-intro");
    const build = container.querySelector(".build-info");
    expect(picker).toBeNull(); // the picker is only shown on request once a kid is active
    expect(follows(link, marketing)).toBe(true);
    expect(follows(marketing, build)).toBe(true);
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
    await waitFor(() =>
      expect(document.querySelector(".app-nav-current-page")?.textContent).toBe(
        "Home | Parent Area",
      ),
    );

    // Return to "/" so BrowserRouter's shared history doesn't leak into later tests in this file.
    // Now on /parent, the breadcrumb itself has its own "Home" link alongside the menu's, so pick
    // the menu's one explicitly (it's last in DOM order, inside .app-nav-menu-panel).
    await user.click(screen.getByRole("button", { name: "Toggle menu" }));
    await user.click(screen.getAllByRole("link", { name: "Home" }).at(-1)!);
    // After going back to home, the (always-visible) switch-kid form should be visible again
    expect(await screen.findByLabelText("Child's name")).toBeInTheDocument();
  });

  // Starting a session from the syllabus (an activity chip/button) needs the per-skill activity list
  // that 057 brings back in Phase 4 (T026-T029), and its Passed status the skill-based progress of
  // Phase 5 (T031-T036). Until then no syllabus row offers an activity to start.
  it.todo(
    "runs a full session end to end and marks the skill Passed on the Syllabus (024-syllabus-competency-score; 057 T026/T035)",
  );

  it.todo(
    "lets a child with existing Grade 1 mastery immediately start a baseline module, and vice versa (017 FR-006/SC-005; 057 T026)",
  );

  it("keeps two children's mastery fully separate when switching", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(await screen.findByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    // Wait for Alex to appear as the active child before adding Sam.
    await waitFor(() =>
      expect(screen.getByText("Alex", { selector: ".app-nav-child-name" })).toBeInTheDocument(),
    );

    // someimprovements.md #14: once a kid is active, SwitchKidCard is hidden until the nav's
    // "Switch kid" link is clicked (its #switch-kid hash) — reveal it again before adding Sam.
    await user.click(screen.getByRole("link", { name: /Alex/ }));
    await user.type(await screen.findByLabelText("Child's name"), "Sam");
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

    await user.type(await screen.findByLabelText("Child's name"), "Alex");
    await user.click(screen.getByRole("button", { name: "Add child" }));

    // Wait for the subjects list to appear
    await waitFor(
      () => expect(screen.getByRole("link", { name: "Mathematics" })).toBeInTheDocument(),
      { timeout: 100000 },
    );
    expect(screen.queryByRole("button", { name: "Activity" })).not.toBeInTheDocument();

    await goToMathematics(user);
    // Mathematics's page opens on the grade's topic overview — a topic's Syllabus tab, then its
    // Activity tab (renamed from Practice), is reached from there.
    expect(screen.queryByRole("button", { name: "Activity" })).not.toBeInTheDocument();
    await user.click(
      await screen.findByRole("button", { name: /Next grade/ }, { timeout: 100000 }),
    );
    await openTopic(user, "Operations");
    await user.click(screen.getByRole("button", { name: "Activity" }));
    expect(await screen.findByRole("button", { name: "Activity" })).toHaveClass("active");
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

      expect(await screen.findByLabelText("Child's name")).toBeInTheDocument();
      await user.type(await screen.findByLabelText("Child's name"), "Alex");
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
      await waitFor(() =>
        expect(document.querySelector(".app-nav-current-page")?.textContent).toBe(
          "Home | Parent Area",
        ),
      );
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
          <Route
            path="/:lang/:subjectId/:grade/:topic/activity"
            element={<SubjectPracticePage />}
          />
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
          return {
            ok: true,
            status: 200,
            text: async () => "# Day 1: kicking off\n\nBody.\n",
          } as Response;
        }
        if (url === "/docs/index.json") {
          return {
            ok: true,
            status: 200,
            json: async () => ({ entries: DOCS_ENTRIES, generatedAt: new Date().toISOString() }),
          } as Response;
        }
        if (url === "/docs/product-vision.md") {
          return {
            ok: true,
            status: 200,
            text: async () => "# Primary Learning Platform\n\nBody.\n",
          } as Response;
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
        await screen.findByRole(
          "link",
          { name: lang === "en" ? /Number sense/ : /Sens du nombre/ },
          { timeout: 10000 },
        ),
      ).toBeInTheDocument();
    },
  );

  it("resolves a specific blog post route at /en/blog/:id", async () => {
    renderAppAt("/en/blog/kicking-off-the-project");

    expect(await screen.findByRole("heading", { name: /day 1: kicking off/i })).toBeInTheDocument();
  });

  // 058-adsense-compliance: the diary is English; under a French URL it is not shown again as
  // duplicate English text, the page says so and links to the English version instead.
  it("shows a language notice, not the English text, at /fr/blog/:id for an English post", async () => {
    renderAppAt("/fr/blog/kicking-off-the-project");

    expect(await screen.findByText("Cet article est rédigé en anglais.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Le lire en anglais" })).toHaveAttribute(
      "href",
      "/en/blog/kicking-off-the-project",
    );
    expect(screen.queryByRole("heading", { name: /day 1: kicking off/i })).not.toBeInTheDocument();
  });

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
    expect(await screen.findByRole("heading", { name: /day 1: kicking off/i })).toBeInTheDocument();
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
    expect(
      await screen.findByRole("link", { name: /Number sense/ }, { timeout: 10000 }),
    ).toBeInTheDocument();
    en.unmount();

    // 028-french-localization: the topic names are genuinely translated ("Sens du nombre"), superseding
    // this test's original 027-era assumption that French reused the English labels verbatim.
    renderSubjectAt("/fr/mathematics");
    expect(
      await screen.findByRole("link", { name: /Sens du nombre/ }, { timeout: 10000 }),
    ).toBeInTheDocument();
  });

  it("renders /fr/mathematics successfully with its chrome text now in French (028-french-localization; no 404, spec Edge Case)", async () => {
    renderSubjectAt("/fr/mathematics");
    expect(screen.queryByText(/couldn't be found/i)).not.toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: /Sens du nombre/ }, { timeout: 10000 }),
    ).toBeInTheDocument();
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
