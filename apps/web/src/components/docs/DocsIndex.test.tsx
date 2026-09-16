import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";

import { DocsIndex } from "./DocsIndex.js";

describe("DocsIndex", () => {
  it("shows a status badge on spec entries but not on product/architecture entries", () => {
    render(
      <MemoryRouter>
        <DocsIndex />
      </MemoryRouter>,
    );

    expect(screen.getAllByText("Shipped").length).toBeGreaterThan(0);
    const visionLink = screen.getByRole("link", { name: /Primary Learning Platform/i });
    expect(visionLink.parentElement?.textContent).not.toMatch(/Shipped|Planned|In Progress/);
  });

  it("links each entry to its /docs/:id page", () => {
    render(
      <MemoryRouter>
        <DocsIndex />
      </MemoryRouter>,
    );

    const link = screen.getByRole("link", { name: /Daily Practice/i });
    expect(link).toHaveAttribute("href", "/en/docs/005-daily-practice");
  });
});
