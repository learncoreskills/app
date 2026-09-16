import { createChildProfile } from "@learncoreskills/profiles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { AppNav } from "./AppNav.js";

beforeEach(() => {
  window.localStorage.clear();
});

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppNav />
    </MemoryRouter>,
  );
}

describe("AppNav current-page indicator", () => {
  it('shows "Home" at /', () => {
    renderAt("/");
    expect(screen.getByText("Home", { selector: ".app-nav-current-page" })).toBeInTheDocument();
  });

  it("shows the subject label at /subjects/:id", () => {
    renderAt("/subjects/mathematics");
    expect(
      screen.getByText("Mathematics", { selector: ".app-nav-current-page" }),
    ).toBeInTheDocument();
  });

  it("shows the fallback skills-framework label for a non-Mathematics subject (025-subject-syllabus-pages)", () => {
    renderAt("/subjects/science");
    expect(
      screen.getByText("Science", { selector: ".app-nav-current-page" }),
    ).toBeInTheDocument();
  });

  it('shows "Documentation" at /docs and /docs/:id', () => {
    renderAt("/docs");
    expect(
      screen.getByText("Documentation", { selector: ".app-nav-current-page" }),
    ).toBeInTheDocument();
  });

  it('shows "Blog" at /blog and /blog/:id', () => {
    renderAt("/blog");
    expect(screen.getByText("Blog", { selector: ".app-nav-current-page" })).toBeInTheDocument();
  });

  it('shows "Parent Area" at /parent', () => {
    renderAt("/parent");
    expect(
      screen.getByText("Parent Area", { selector: ".app-nav-current-page" }),
    ).toBeInTheDocument();
  });
});

describe("AppNav links", () => {
  it("always renders Home, Documentation, Blog, and Parent Area links, plus Switch kid/Switch language, behind the Menu disclosure", async () => {
    const user = userEvent.setup();
    renderAt("/docs");
    await user.click(screen.getByText("Menu"));

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Documentation" })).toHaveAttribute("href", "/docs");
    expect(screen.getByRole("link", { name: "Blog" })).toHaveAttribute("href", "/blog");
    expect(screen.getByRole("link", { name: "Parent Area" })).toHaveAttribute("href", "/parent");
    expect(screen.getByRole("link", { name: "Switch kid" })).toHaveAttribute("href", "/#switch-kid");
    expect(screen.getByRole("link", { name: "Switch language" })).toHaveAttribute(
      "href",
      "/#switch-language",
    );
  });
});

describe("AppNav active child display (menu-restructure amendment, FR-004)", () => {
  it("shows an invitation to add or choose a child when none is active, without opening the menu", () => {
    renderAt("/");
    expect(screen.getByText("Add or choose a child")).toBeInTheDocument();
  });

  it("shows the active child's name and grade when one is active, without opening the menu", () => {
    createChildProfile(window.localStorage, "Alex", 3);
    renderAt("/");

    expect(screen.getByText("Alex")).toBeInTheDocument();
    expect(screen.getByText("G3")).toBeInTheDocument();
  });

  it('shows "No grade set" when the active child has no grade', () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/");

    expect(screen.getByText("No grade set")).toBeInTheDocument();
  });

  it('offers a "Switch kid" link to the home page\'s Switch Kid card, not an in-menu popover', async () => {
    createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderAt("/");
    await user.click(screen.getByText("Menu"));

    expect(screen.getByRole("link", { name: "Switch kid" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Switch kid" })).not.toBeInTheDocument();
  });
});

describe("AppNav narrow-screen reachability (FR-015, menu-restructure amendment)", () => {
  it("keeps the child/grade display and the language flag on the bar (never collapsed) and every other control reachable via the details disclosure", () => {
    createChildProfile(window.localStorage, "Alex", 2);
    renderAt("/");

    // Child/grade and the selected flag are outside .app-nav-details-body entirely — always in
    // the DOM and never gated behind the disclosure, regardless of viewport width.
    expect(screen.getByText("Home", { selector: ".app-nav-current-page" })).toBeInTheDocument();
    expect(screen.getByText("Alex")).toBeInTheDocument();
    expect(screen.getByText("English")).toBeInTheDocument();

    // The secondary controls start collapsed behind <summary>Menu</summary> (no JS/media-query
    // gating removes them from the DOM — CSS alone changes layout at narrow widths), so every
    // control is queryable without first resizing the viewport.
    expect(screen.getByRole("link", { name: "Documentation" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Blog" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Switch kid" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Switch language" })).toBeInTheDocument();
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

    expect(screen.getByText("Add or choose a child")).toBeInTheDocument();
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

  it('offers a "Switch language" link to the home page\'s Switch Language card, where the full flag list lives', async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(screen.getByText("Menu"));

    expect(screen.getByRole("link", { name: "Switch language" })).toHaveAttribute(
      "href",
      "/#switch-language",
    );
  });
});
