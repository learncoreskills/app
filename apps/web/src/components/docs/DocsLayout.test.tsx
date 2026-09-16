import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";

import { DocsLayout } from "./DocsLayout.js";

describe("DocsLayout", () => {
  it("renders its content inside the docs theme shell", () => {
    render(
      <MemoryRouter>
        <DocsLayout>
          <p>content</p>
        </DocsLayout>
      </MemoryRouter>,
    );

    expect(screen.getByText("content")).toBeInTheDocument();
  });
});
