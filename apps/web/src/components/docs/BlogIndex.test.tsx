import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";

import { BlogIndex } from "./BlogIndex.js";

describe("BlogIndex", () => {
  it("lists posts newest first and excludes non-post files", () => {
    render(
      <MemoryRouter>
        <BlogIndex />
      </MemoryRouter>,
    );

    const links = screen.getAllByRole("link");
    expect(links[0]).toHaveAttribute("href", "/blog/daily-practice-plan-and-implementation");
    expect(screen.queryByRole("link", { name: /README/i })).not.toBeInTheDocument();
  });
});
