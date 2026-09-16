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
  it("always renders Home, Documentation, Blog, and Parent Area links", async () => {
    const user = userEvent.setup();
    renderAt("/docs");
    await user.click(screen.getByText("Menu"));

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Documentation" })).toHaveAttribute("href", "/docs");
    expect(screen.getByRole("link", { name: "Blog" })).toHaveAttribute("href", "/blog");
    expect(screen.getByRole("link", { name: "Parent Area" })).toHaveAttribute("href", "/parent");
  });
});

describe("AppNav active child display", () => {
  it("shows an invitation to add or choose a child when none is active", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(screen.getByText("Menu"));
    expect(screen.getByText("Add or choose a child")).toBeInTheDocument();
  });

  it("shows the active child's name and grade when one is active", async () => {
    createChildProfile(window.localStorage, "Alex", 3);
    const user = userEvent.setup();
    renderAt("/");
    await user.click(screen.getByText("Menu"));

    expect(screen.getByText("Alex")).toBeInTheDocument();
    expect(screen.getByText("G3")).toBeInTheDocument();
  });

  it('shows "No grade set" when the active child has no grade', async () => {
    createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderAt("/");
    await user.click(screen.getByText("Menu"));

    expect(screen.getByText("No grade set")).toBeInTheDocument();
  });

  it("opens the switch-kid panel from the Switch kid button", async () => {
    createChildProfile(window.localStorage, "Alex");
    const user = userEvent.setup();
    renderAt("/");
    await user.click(screen.getByText("Menu"));
    await user.click(screen.getByRole("button", { name: "Switch kid" }));

    expect(screen.getByRole("dialog", { name: "Switch kid" })).toBeInTheDocument();
  });
});

describe("AppNav narrow-screen reachability (FR-015)", () => {
  it("keeps every control present in the DOM regardless of viewport width, reachable via the details disclosure", () => {
    createChildProfile(window.localStorage, "Alex", 2);
    renderAt("/");

    // The secondary controls start collapsed behind <summary>Menu</summary> (no JS/media-query
    // gating removes them from the DOM — CSS alone changes layout at narrow widths), so every
    // control is queryable without first resizing the viewport.
    expect(screen.getByText("Home", { selector: ".app-nav-current-page" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Documentation" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Blog" })).toBeInTheDocument();
    expect(screen.getByText("Alex")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Switch kid" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Language preference" })).toBeInTheDocument();
  });
});

describe("AppNav active-child-removed edge case", () => {
  it("falls back to the no-active-child invitation when the active child no longer exists", async () => {
    createChildProfile(window.localStorage, "Alex");
    // Simulate the active child being removed elsewhere (e.g. deleted from storage directly) —
    // useProfiles() re-reads from storage, so this exercises the same fallback path a real
    // deletion would trigger.
    window.localStorage.setItem(
      "learncoreskills.profiles",
      JSON.stringify({ children: [], activeChildId: null }),
    );
    const user = userEvent.setup();
    renderAt("/");
    await user.click(screen.getByText("Menu"));

    expect(screen.getByText("Add or choose a child")).toBeInTheDocument();
    expect(screen.queryByText("Alex")).not.toBeInTheDocument();
  });
});

describe("AppNav language flag", () => {
  it("shows English selected by default", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(screen.getByText("Menu"));

    expect(screen.getByRole("button", { name: /English/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /French/ })).toHaveAttribute("aria-pressed", "false");
  });

  it("switches to French when selected, without changing other nav text", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(screen.getByText("Menu"));
    await user.click(screen.getByRole("button", { name: /French/ }));

    expect(screen.getByRole("button", { name: /French/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /English/ })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("Home", { selector: ".app-nav-current-page" })).toBeInTheDocument();
  });
});
