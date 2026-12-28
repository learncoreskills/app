import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChildProfile } from "@learncoreskills/profiles";

import { App } from "./App.js";
import { DEFAULT_CAPTAIN } from "./domain/sea/captain.js";
import { getQuest, recordRound, updateQuest } from "./storage/quest.js";
import { ProfilesProvider } from "./hooks/useProfiles.js";
import { SubjectPracticePage } from "./components/SubjectPracticePage.js";
import { resetSubjectLoaderForTests } from "./domain/session/subjectLoader.js";

beforeEach(() => {
  window.localStorage.clear();
  window.history.pushState({}, "", "/en/");
});

/** Adds a child on the home page: the captain maker opens (095). */
async function addAlex(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.type(await screen.findByLabelText("Child's name"), "Alex");
  await user.click(screen.getByRole("button", { name: "Add child" }));
  await screen.findByRole("heading", { level: 1, name: "Who is the captain?" }, { timeout: 10000 });
}

/** Takes the default captain and the first starter. */
async function makeCaptain(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.click(screen.getByRole("button", { name: "Next" }));
  await user.click(screen.getByRole("button", { name: "Yes!" }));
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

  it("opens the main page of the game once a child is added, without the site's articles, and the map from there (095, 096)", async () => {
    const user = userEvent.setup();
    render(<App />);
    await addAlex(user);
    await makeCaptain(user);
    expect(await screen.findByRole("heading", { level: 1, name: "Where shall we sail?" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/en/");
    expect(document.querySelector(".list-intro")).toBeNull();
    await user.click(screen.getByRole("link", { name: /The Math Sea/ }));
    expect(await screen.findByRole("heading", { level: 1, name: "The Math Sea" }, { timeout: 20000 })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/en/mathematics");
    expect(document.body).toHaveClass("sea-open");
    expect(document.querySelectorAll(".sea-isle")).toHaveLength(16);
    expect(document.querySelector(".list-intro")).toBeNull();
    expect(screen.queryByText("Free practice for every core skill before middle school")).toBeNull();
  });

  it("keeps a returning child on the main page, and still shows the players on request (096)", async () => {
    const { id } = createChildProfile(window.localStorage, "Alex");
    updateQuest(id, (q) => ({ ...q, captain: DEFAULT_CAPTAIN, friends: ["tizon"], crew: ["tizon"] }));
    const { unmount } = render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "Where shall we sail?" }, { timeout: 10000 })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/en/");
    unmount();
    window.history.pushState({}, "", "/en/#switch-kid");
    render(<App />);
    expect(await screen.findByLabelText("Child's name")).toBeInTheDocument();
    expect(document.querySelector(".list-intro")).toBeNull();
  });

  it("keeps two children's stars and captains separate when switching (095)", async () => {
    const user = userEvent.setup();
    const alex = createChildProfile(window.localStorage, "Alex");
    const sam = createChildProfile(window.localStorage, "Sam");
    recordRound(alex.id, "K", "some-game", { correct: 10, total: 10, helped: false });
    window.history.pushState({}, "", "/en/#switch-kid");
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Switch to Sam" }));
    await screen.findByRole("heading", { level: 1, name: "Who is the captain?" }, { timeout: 10000 });
    expect(window.location.pathname + window.location.hash).toBe("/en/");
    expect(getQuest(sam.id).stars).toEqual({});
    expect(getQuest(alex.id).stars).toEqual({ "K/some-game": 3 });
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

    it("shows the frame at once, and lets a child make a captain, with no subject loaded", async () => {
      const user = userEvent.setup();
      render(<App />);
      expect(screen.getByRole("button", { name: "Toggle menu" })).toBeInTheDocument();
      await addAlex(user);
      expect(document.querySelector(".sea-top")).toBeInTheDocument();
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
      const { id } = createChildProfile(window.localStorage, "Alex");
      updateQuest(id, (q) => ({ ...q, captain: DEFAULT_CAPTAIN, friends: ["tizon"], crew: ["tizon"] }));
      renderAppAt(`/${lang}/mathematics`);

      // Every island says which topic it is.
      expect(
        (
          await screen.findAllByRole(
            "link",
            { name: lang === "en" ? /Number sense/ : /Sens du nombre/ },
            { timeout: 10000 },
          )
        ).length,
      ).toBeGreaterThan(0);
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
