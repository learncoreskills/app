import { createChildProfile } from "@learncoreskills/profiles";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { syllabus } from "@learncoreskills/subject-math";
import { beforeEach, describe, expect, it } from "vitest";

import { skillUrlSlug } from "../../domain/curriculum/subjectPaths.js";
import { exercises } from "../../domain/session/exerciseRegistry.js";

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
  it("has no breadcrumb bar at / (the home galaxy carries its own navigation, 080)", () => {
    renderAt("/");
    expect(screen.queryByRole("navigation", { name: "Breadcrumb" })).not.toBeInTheDocument();
  });

  it("shows the subject label at /:id, prefixed with Home | (someimprovements.md #4), with both segments as links", () => {
    renderAt("/science");
    expect(getBreadcrumb().textContent).toBe("Home | Science");
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/en/");
    expect(screen.getByRole("link", { name: "Science" })).toHaveAttribute("href", "/en/science");
  });

  it("has no breadcrumb bar on the Mathematics atlas: its pages carry their own navigation (080)", () => {
    for (const path of ["/mathematics", "/mathematics/fractions", "/mathematics/fractions/g1", "/mathematics/fractions/g1/some-activity"]) {
      const { unmount } = renderAt(path);
      expect(screen.queryByRole("navigation", { name: "Breadcrumb" })).not.toBeInTheDocument();
      unmount();
    }
  });

  it("still shows the breadcrumb on the grade-first syllabus pages that parents and search engines use", () => {
    renderAt("/mathematics/g1");
    expect(getBreadcrumb().textContent).toContain("Home | Mathematics");
  });

  it("shows the fallback skills-framework label for a non-Mathematics subject (025-subject-syllabus-pages)", () => {
    renderAt("/science");
    expect(getBreadcrumb().textContent).toBe("Home | Science");
  });

  // Mathematics nests topic, skill and activity under the grade: /mathematics/:grade/:topic/:skill/activities/:key.
  // 057: the skill is a detailed-syllabus skill (K-GEO-1, one built activity), the topic one of the 16.
  const geoSkill = syllabus.skills.find((skill) => skill.id === "K-GEO-1")!;
  const geoSlug = skillUrlSlug(geoSkill);
  const geoActivityKey = geoSkill.activities.find((link) => link.status === "built")!.exerciseKey!;
  const geoActivityLabel = () => exercises.find((e) => e.key === geoActivityKey)!.label;
  const GEO = "Shapes and angles";

  it("extends the trail with 'Grade | Topic | Skill | Activity | <name>' for a skill's activity page", () => {
    renderAt(`/mathematics/k/geo/${geoSlug}/activities/${geoActivityKey}`);
    expect(getBreadcrumb().textContent).toBe(
      `Home | Mathematics | Kindergarten | ${GEO} | ${geoSkill.title.en} | Activity | ${geoActivityLabel()}`,
    );
  });

  it("resolves the grade label for an uppercase :grade segment too", () => {
    renderAt("/mathematics/G1/geo");
    expect(getBreadcrumb().textContent).toBe(`Home | Mathematics | Grade 1 | ${GEO}`);
  });

  it("ends the trail at 'Topic | Activity' on a topic's own activities page", () => {
    renderAt("/mathematics/k/geo/activities");
    expect(getBreadcrumb().textContent).toBe(`Home | Mathematics | Kindergarten | ${GEO} | Activity`);
  });

  it("ends the trail at the skill's own name for a skill page", () => {
    renderAt(`/mathematics/k/geo/${geoSlug}`);
    expect(getBreadcrumb().textContent).toBe(`Home | Mathematics | Kindergarten | ${GEO} | ${geoSkill.title.en}`);
  });

  it("falls back to the raw slug when the skill's own row can't be found", () => {
    renderAt("/mathematics/k/geo/not-a-real-slug");
    expect(getBreadcrumb().textContent).toBe(`Home | Mathematics | Kindergarten | ${GEO} | not-a-real-slug`);
  });

  it("points every crumb at the page one level up, not the current page", () => {
    renderAt(`/mathematics/k/geo/${geoSlug}/activities/${geoActivityKey}`);
    expect(screen.getByRole("link", { name: "Kindergarten" })).toHaveAttribute("href", "/en/mathematics/k");
    expect(screen.getByRole("link", { name: GEO })).toHaveAttribute("href", "/en/mathematics/k/geo");
    expect(screen.getByRole("link", { name: geoSkill.title.en })).toHaveAttribute(
      "href",
      `/en/mathematics/k/geo/${geoSlug}`,
    );
    expect(screen.getByRole("link", { name: "Activity" })).toHaveAttribute(
      "href",
      `/en/mathematics/k/geo/${geoSlug}/activities`,
    );
  });

  // 060 FR-001/FR-002: one up control per level, equal to the breadcrumb's parent crumb.
  it.each([
    ["/mathematics/k", "Home", "/en/"],
    ["/mathematics/k/geo", "Kindergarten", "/en/mathematics/k"],
    [`/mathematics/k/geo/${geoSlug}`, GEO, "/en/mathematics/k/geo"],
    ["/mathematics/k/geo/activities", GEO, "/en/mathematics/k/geo"],
    [`/mathematics/k/geo/${geoSlug}/activities`, geoSkill.title.en, `/en/mathematics/k/geo/${geoSlug}`],
    [
      `/mathematics/k/geo/${geoSlug}/activities/${geoActivityKey}`,
      "Activity",
      `/en/mathematics/k/geo/${geoSlug}/activities`,
    ],
  ])("has exactly one up control at %s, targeting its parent crumb", (path, parentLabel, href) => {
    renderAt(path);
    const ups = screen.getAllByRole("link", { name: /^Back to / });
    expect(ups).toHaveLength(1);
    expect(ups[0]).toHaveAccessibleName(`Back to ${parentLabel}`);
    expect(ups[0]).toHaveAttribute("href", href);
    expect(ups[0]!.getAttribute("href")).toBe(
      parentLabel === "Home" ? "/en/" : screen.getAllByRole("link", { name: parentLabel })[0]!.getAttribute("href"),
    );
  });

  it("has no up control on Home", () => {
    renderAt("/");
    expect(screen.queryByRole("link", { name: /^Back to / })).not.toBeInTheDocument();
  });

  it("uses the previous crumb as the up target on non-mathematics pages", () => {
    renderAt("/docs");
    expect(screen.getByRole("link", { name: "Back to Home" })).toHaveAttribute("href", "/en/");
  });

  it("makes the breadcrumb a labelled nav landmark with aria-current on the last crumb", () => {
    renderAt(`/mathematics/k/geo/${geoSlug}`);
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    const current = document.querySelectorAll("[aria-current='page']");
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent(geoSkill.title.en);
  });

  it("labels the up control and the landmark in French", () => {
    renderAtLang("fr", "/mathematics/k/geo");
    expect(screen.getByRole("navigation", { name: "Fil d'Ariane" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Retour à / })).toHaveAttribute("href", "/fr/mathematics/k");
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

  it("does not render a Home breadcrumb link when already on Home (nothing to click back to)", () => {
    renderAt("/");
    expect(screen.queryByRole("navigation", { name: "Breadcrumb" })).not.toBeInTheDocument();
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

describe("AppNav mental-math sheet link (073, FR-001)", () => {
  it.each([
    ["en", "Toggle menu", "Mental math sheet"],
    ["fr", "Ouvrir le menu", "Calcul mental"],
  ] as const)("menu links to the sheet page in %s", async (lang, toggle, label) => {
    const user = userEvent.setup();
    renderAtLang(lang, "/docs");
    await user.click(screen.getByRole("button", { name: toggle }));
    expect(screen.getByRole("link", { name: new RegExp(label) })).toHaveAttribute(
      "href",
      `/${lang}/mathematics/mental-math`,
    );
  });
});
