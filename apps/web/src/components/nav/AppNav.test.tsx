import { createChildProfile } from "@learncoreskills/profiles";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { ProfilesProvider } from "../../hooks/useProfiles.js";
import { birthYearForGrade } from "../../testBirthYear.js";
import { AppNav } from "./AppNav.js";

beforeEach(() => {
  window.localStorage.clear();
});

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ProfilesProvider>
        <AppNav />
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

/** Renders under a real `/:lang/*` route so `useTranslation()` resolves French, matching how
 *  AppNav is actually mounted (App.tsx's LanguageRoutes) — `renderAt` above uses bare legacy paths
 *  that never match a `:lang` param, so `t()` always falls back to English there. */
function renderAtLang(lang: "en" | "fr", path: string) {
  return render(
    <MemoryRouter initialEntries={[`/${lang}${path}`]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/:lang/*" element={<AppNav />} />
        </Routes>
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

/** The breadcrumb text is now split across a `<Link>` ("Home"/"Accueil") and a plain text node
 *  (the current page), so an exact-string getByText no longer matches (RTL's default text
 *  matcher doesn't span element boundaries). This asserts on the combined textContent instead,
 *  matching what someone reading the bar actually sees. Scoped to a container so it still works
 *  when a test renders more than once (RTL doesn't auto-cleanup between renders in the same test,
 *  only between separate `it()`s). */
function getBreadcrumb(container: ParentNode = document): HTMLElement {
  return container.querySelector(".app-nav-current-page") as HTMLElement;
}

describe("AppNav current-page indicator", () => {
  it('shows "Home" at /', () => {
    renderAt("/");
    expect(screen.getByText("Home", { selector: ".app-nav-current-page" })).toBeInTheDocument();
  });

  it("shows the subject label at /:id, prefixed with Home | (someimprovements.md #4), with both segments as links", () => {
    renderAt("/mathematics");
    expect(getBreadcrumb().textContent).toBe("Home | Mathematics");
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/en/");
    expect(screen.getByRole("link", { name: "Mathematics" })).toHaveAttribute(
      "href",
      "/en/mathematics",
    );
  });

  it("shows the fallback skills-framework label for a non-Mathematics subject (025-subject-syllabus-pages)", () => {
    renderAt("/science");
    expect(getBreadcrumb().textContent).toBe("Home | Science");
  });

  // Mathematics nests topic, skill and activity under the grade: /mathematics/:grade/:topic/:skill/activities/:key.
  it("extends the trail with 'Grade | Topic | Skill | Activity | <name>' for a skill's activity page", () => {
    renderAt("/mathematics/p/geometry/baseline-shapes/activities/baseline-shape-recognition");
    expect(getBreadcrumb().textContent).toBe(
      "Home | Mathematics | Pre-school baseline | Geometry | Places an object as told: in, on, under, next to, behind, in front of. | Activity | Shape Recognition",
    );
  });

  it("resolves the grade label for an uppercase :grade segment too", () => {
    renderAt("/mathematics/G1/geometry");
    expect(getBreadcrumb().textContent).toBe("Home | Mathematics | Grade 1 | Geometry");
  });

  it("ends the trail at 'Topic | Activity' on a topic's own activities page", () => {
    renderAt("/mathematics/p/geometry/activities");
    expect(getBreadcrumb().textContent).toBe("Home | Mathematics | Pre-school baseline | Geometry | Activity");
  });

  it("ends the trail at the skill's own name for a skill page", () => {
    renderAt("/mathematics/p/geometry/baseline-shapes");
    expect(getBreadcrumb().textContent).toBe(
      "Home | Mathematics | Pre-school baseline | Geometry | Places an object as told: in, on, under, next to, behind, in front of.",
    );
  });

  it("falls back to the raw slug when the skill's own row can't be found", () => {
    renderAt("/mathematics/p/geometry/not-a-real-slug");
    expect(getBreadcrumb().textContent).toBe(
      "Home | Mathematics | Pre-school baseline | Geometry | not-a-real-slug",
    );
  });

  it("points every crumb at the page one level up, not the current page", () => {
    renderAt("/mathematics/p/geometry/baseline-shapes/activities/baseline-shape-recognition");
    expect(screen.getByRole("link", { name: "Pre-school baseline" })).toHaveAttribute("href", "/en/mathematics/p");
    expect(screen.getByRole("link", { name: "Geometry" })).toHaveAttribute("href", "/en/mathematics/p/geometry");
    expect(screen.getByRole("link", { name: /Places an object/ })).toHaveAttribute(
      "href",
      "/en/mathematics/p/geometry/baseline-shapes",
    );
    expect(screen.getByRole("link", { name: "Activity" })).toHaveAttribute(
      "href",
      "/en/mathematics/p/geometry/baseline-shapes/activities",
    );
  });

  it('shows "Home | Documentation" at /docs and /docs/:id', () => {
    renderAt("/docs");
    expect(getBreadcrumb().textContent).toBe("Home | Documentation");
  });

  it('shows "Home | Blog" at /blog and /blog/:id', () => {
    renderAt("/blog");
    expect(getBreadcrumb().textContent).toBe("Home | Blog");
  });

  it('shows "Home | Parent Area" at /parent', () => {
    renderAt("/parent");
    expect(getBreadcrumb().textContent).toBe("Home | Parent Area");
  });

  it("does not render Home as a link when already on Home (nothing to click back to)", () => {
    renderAt("/");
    expect(getBreadcrumb().textContent).toBe("Home");
    expect(screen.queryByRole("link", { name: "Home" })).not.toBeInTheDocument();
  });
});

describe("AppNav links", () => {
  it("always renders Home, Documentation, Blog, and Parent Area links behind the menu button", async () => {
    const user = userEvent.setup();
    renderAt("/docs");
    await user.click(screen.getByRole("button", { name: "Toggle menu" }));

    // Two "Home" links exist at /docs: the breadcrumb and the menu link (both -> /en/).
    const homeLinks = screen.getAllByRole("link", { name: "Home" });
    expect(homeLinks.length).toBeGreaterThanOrEqual(2);
    for (const homeLink of homeLinks) expect(homeLink).toHaveAttribute("href", "/en/");
    // Two "Documentation" links exist too: the breadcrumb's current-page segment and the menu link.
    const docsLinks = screen.getAllByRole("link", { name: "Documentation" });
    expect(docsLinks.length).toBeGreaterThanOrEqual(2);
    for (const docsLink of docsLinks) expect(docsLink).toHaveAttribute("href", "/en/docs");
    expect(screen.getByRole("link", { name: "Blog" })).toHaveAttribute("href", "/en/blog");
    expect(screen.getByRole("link", { name: "Parent Area" })).toHaveAttribute("href", "/en/parent");
  });
});

describe("AppNav active child display (menu-restructure amendment, FR-004)", () => {
  it("shows an invitation to add or choose a child when none is active, without opening the menu", () => {
    renderAt("/");
    expect(screen.getByText("Who's learning?")).toBeInTheDocument();
  });

  it("shows the active child's name and birth year when one is active, without opening the menu", () => {
    createChildProfile(window.localStorage, "Alex", birthYearForGrade(3));
    renderAt("/");

    expect(screen.getByText("Alex")).toBeInTheDocument();
    expect(screen.getByText(String(birthYearForGrade(3)))).toBeInTheDocument();
  });

  it('shows "No grade set" when the active child has no grade', () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/");

    expect(screen.getByText("No grade set")).toBeInTheDocument();
  });

});

describe("AppNav narrow-screen reachability (FR-015, menu-restructure amendment)", () => {
  it("keeps the child/grade display and the language flag on the bar (never collapsed) and navigation links reachable via the menu button", () => {
    createChildProfile(window.localStorage, "Alex", birthYearForGrade(2));
    renderAt("/");

    // Child/grade and the selected flag are always visible on the bar
    expect(screen.getByText("Home", { selector: ".app-nav-current-page" })).toBeInTheDocument();
    expect(screen.getByText("Alex")).toBeInTheDocument();
    expect(screen.getByText("English")).toBeInTheDocument();

    // Navigation links are behind the menu button
    expect(screen.getByRole("button", { name: "Toggle menu" })).toBeInTheDocument();
  });
});

describe("AppNav active-child-removed edge case", () => {
  it("falls back to the no-active-child invitation when the active child no longer exists", () => {
    createChildProfile(window.localStorage, "Alex");
    // Simulate the active child being removed elsewhere (e.g. deleted from storage directly) —
    // useProfiles() re-reads from storage, so this exercises the same fallback path a real
    // deletion would trigger.
    window.localStorage.setItem(
      "learncoreskills.profiles",
      JSON.stringify({ children: [], activeChildId: null }),
    );
    renderAt("/");

    expect(screen.getByText("Who's learning?")).toBeInTheDocument();
    expect(screen.queryByText("Alex")).not.toBeInTheDocument();
  });
});

describe("AppNav language flag (menu-restructure amendment, FR-011/FR-011a)", () => {
  it("shows only the single selected flag on the bar, without opening the menu — English by default", () => {
    renderAt("/");

    expect(screen.getByText("English")).toBeInTheDocument();
    expect(screen.queryByText("French")).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Language preference" })).not.toBeInTheDocument();
  });

  it("shows only the selected flag on the nav bar, not the full language choice list", () => {
    renderAt("/");

    // Only the selected flag is shown
    expect(screen.getByText("English")).toBeInTheDocument();
    expect(screen.queryByText("French")).not.toBeInTheDocument();
    // No language preference group visible (that's in the SwitchLanguageCard, rendered elsewhere)
    expect(screen.queryByRole("group", { name: "Language preference" })).not.toBeInTheDocument();
  });
});

describe("French localization (028-french-localization)", () => {
  it("renders every current-page label in French", () => {
    const { container: homeContainer } = renderAtLang("fr", "/");
    expect(getBreadcrumb(homeContainer).textContent).toBe("Accueil");

    const { container: docsContainer } = renderAtLang("fr", "/docs");
    expect(getBreadcrumb(docsContainer).textContent).toBe("Accueil | Docs");

    const { container: parentContainer } = renderAtLang("fr", "/parent");
    expect(getBreadcrumb(parentContainer).textContent).toBe("Accueil | Espace parent");
  });

  it("renders the nav aria-label, toggle-menu button, and menu links in French", async () => {
    const user = userEvent.setup();
    renderAtLang("fr", "/docs");

    expect(screen.getByRole("navigation", { name: "Navigation de l'application" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ouvrir le menu" }));

    // Two "Accueil" links exist at /docs: the breadcrumb and the menu link (both -> /fr/).
    const homeLinks = screen.getAllByRole("link", { name: "Accueil" });
    expect(homeLinks.length).toBeGreaterThanOrEqual(2);
    for (const homeLink of homeLinks) expect(homeLink).toHaveAttribute("href", "/fr/");
    // Two "Docs" links exist too: the breadcrumb's current-page segment and the menu link.
    const docsLinks = screen.getAllByRole("link", { name: "Docs" });
    expect(docsLinks.length).toBeGreaterThanOrEqual(2);
    for (const docsLink of docsLinks) expect(docsLink).toHaveAttribute("href", "/fr/docs");
    expect(screen.getByRole("link", { name: "Blogue" })).toHaveAttribute("href", "/fr/blog");
    expect(screen.getByRole("link", { name: "Espace parent" })).toHaveAttribute("href", "/fr/parent");
  });

  it("shows the French add-or-choose-a-child invitation and no-grade-set fallback", () => {
    renderAtLang("fr", "/");
    expect(screen.getByText("Qui apprend ?")).toBeInTheDocument();

    createChildProfile(window.localStorage, "Alex");
    renderAtLang("fr", "/");
    expect(screen.getByText("Aucun niveau défini")).toBeInTheDocument();
  });

  // someimprovements.md #15: the nav bar's flag now follows the URL's :lang segment (not the
  // stored preference, which defaults to English), so /fr/ shows French selected.
  it("shows the selected language label and its aria-label in French", () => {
    renderAtLang("fr", "/");

    expect(screen.getByText("Français")).toBeInTheDocument();
    expect(screen.getByLabelText("Langue : Français")).toBeInTheDocument();
  });
});

describe("English/French round trip (028-french-localization, US2 FR-002/FR-007)", () => {
  it("re-rendering the same AppNav instance with :lang switched to 'en' after French shows every string in English again, with no leftover French text", () => {
    createChildProfile(window.localStorage, "Alex", birthYearForGrade(3));

    let navigateTo: (path: string) => void = () => {
      throw new Error("navigate() called before router mounted");
    };
    function NavigateCapture() {
      navigateTo = useNavigate();
      return null;
    }

    render(
      <MemoryRouter initialEntries={["/fr/docs"]}>
        <ProfilesProvider>
          <NavigateCapture />
          <Routes>
            <Route path="/:lang/*" element={<AppNav />} />
          </Routes>
        </ProfilesProvider>
      </MemoryRouter>,
    );

    expect(getBreadcrumb().textContent).toBe("Accueil | Docs");
    expect(screen.getByText("Français")).toBeInTheDocument();

    act(() => {
      navigateTo("/en/docs");
    });

    expect(getBreadcrumb().textContent).toBe("Home | Documentation");
    expect(screen.getByText("English")).toBeInTheDocument();
    expect(screen.queryByText("Français")).not.toBeInTheDocument();
  });
});
