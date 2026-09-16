import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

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

  describe("French localization (028-french-localization)", () => {
    it("renders the heading, intro, category headings, and status badges in French", () => {
      render(
        <MemoryRouter initialEntries={["/fr/docs"]}>
          <Routes>
            <Route path="/:lang/docs" element={<DocsIndex />} />
          </Routes>
        </MemoryRouter>,
      );

      expect(screen.getByText("Documentation technique")).toBeInTheDocument();
      expect(
        screen.getByText("Chaque spécification et document de référence derrière ce produit, publié ou prévu."),
      ).toBeInTheDocument();
      expect(screen.getByText("Spécifications")).toBeInTheDocument();
      expect(screen.getAllByText("Publié").length).toBeGreaterThan(0);
    });

    it("links each entry to its /fr/docs/:id page", () => {
      render(
        <MemoryRouter initialEntries={["/fr/docs"]}>
          <Routes>
            <Route path="/:lang/docs" element={<DocsIndex />} />
          </Routes>
        </MemoryRouter>,
      );

      const link = screen.getByRole("link", { name: /Daily Practice/i });
      expect(link).toHaveAttribute("href", "/fr/docs/005-daily-practice");
    });
  });
});
