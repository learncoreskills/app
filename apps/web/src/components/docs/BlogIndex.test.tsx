import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";

import { BlogIndex } from "./BlogIndex.js";

describe("BlogIndex", () => {
  it("lists posts newest first with a summary and excludes non-post files", () => {
    render(
      <MemoryRouter>
        <BlogIndex />
      </MemoryRouter>,
    );

    const links = screen.getAllByRole("link");
    expect(links[0]).toHaveAttribute("href", "/blog/a-chart-that-shows-the-whole-picture");
    expect(screen.queryByRole("link", { name: /README/i })).not.toBeInTheDocument();
    expect(document.querySelectorAll(".docs-entry-summary").length).toBeGreaterThan(0);
  });

  it("does not show pagination controls when there are 5 or fewer posts", () => {
    render(
      <MemoryRouter>
        <BlogIndex />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("navigation", { name: /blog pages/i })).not.toBeInTheDocument();
  });
});
