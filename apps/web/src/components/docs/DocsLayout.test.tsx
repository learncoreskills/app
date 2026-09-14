import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";

import { DocsLayout } from "./DocsLayout.js";

describe("DocsLayout", () => {
  it("always renders links back to the practice app, documentation, and blog", () => {
    render(
      <MemoryRouter>
        <DocsLayout>
          <p>content</p>
        </DocsLayout>
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: "Back to practice app" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Documentation" })).toHaveAttribute("href", "/docs");
    expect(screen.getByRole("link", { name: "Blog" })).toHaveAttribute("href", "/blog");
  });
});
