import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { DocsIndex } from "./DocsIndex.js";

const REAL_ENTRIES = [
  {
    id: "product-vision",
    title: "Primary Learning Platform",
    contentUrl: "product-vision.md",
  },
  {
    id: "architecture-architecture",
    title: "Technical Architecture",
    contentUrl: "architecture-architecture.md",
  },
];

function stubFetchWithEntries(entries: unknown[]): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ entries, generatedAt: new Date().toISOString() }),
    })),
  );
}

describe("DocsIndex", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows a status badge on spec entries but not on product/architecture entries, once the docs index fetch resolves", async () => {
    stubFetchWithEntries(REAL_ENTRIES);

    render(
      <MemoryRouter>
        <DocsIndex />
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getByRole("link", { name: /Primary Learning Platform/i })).toBeInTheDocument(),
    );
    expect(screen.getAllByText("Shipped").length).toBeGreaterThan(0);
    const visionLink = screen.getByRole("link", { name: /Primary Learning Platform/i });
    expect(visionLink.parentElement?.textContent).not.toMatch(/Shipped|Planned|In Progress/);
  });

  it("links each spec entry to its /docs/:id page (spec entries stay build-time inlined)", () => {
    render(
      <MemoryRouter>
        <DocsIndex />
      </MemoryRouter>,
    );

    const link = screen.getByRole("link", { name: /Mastery and Scoring/i });
    expect(link).toHaveAttribute("href", "/en/docs/mastery-and-scoring");
  });

  it("links each product/architecture entry to its /docs/:id page, once the fetch resolves", async () => {
    stubFetchWithEntries(REAL_ENTRIES);

    render(
      <MemoryRouter>
        <DocsIndex />
      </MemoryRouter>,
    );

    const link = await screen.findByRole("link", { name: /Primary Learning Platform/i });
    expect(link).toHaveAttribute("href", "/en/docs/product-vision");
  });

  it('shows an unavailable message and no crash when the docs index fetch fails (contracts/content-index-contract.md §3), while spec entries still render', async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network error");
      }),
    );

    render(
      <MemoryRouter>
        <DocsIndex />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(screen.getByRole("link", { name: /Mastery and Scoring/i })).toBeInTheDocument();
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

      expect(screen.getByRole("heading", { level: 1, name: "Centre d'aide" })).toBeInTheDocument();
      expect(
        screen.getByText("Des guides courts et clairs pour les parents et les enseignants qui utilisent learnCoreSkills."),
      ).toBeInTheDocument();
      expect(screen.getByText("Spécifications")).toBeInTheDocument();
      expect(screen.getAllByText("Publié").length).toBeGreaterThan(0);
    });

    it("links each spec entry to its /fr/docs/:id page", () => {
      render(
        <MemoryRouter initialEntries={["/fr/docs"]}>
          <Routes>
            <Route path="/:lang/docs" element={<DocsIndex />} />
          </Routes>
        </MemoryRouter>,
      );

      const link = screen.getByRole("link", { name: /Mastery and Scoring/i });
      expect(link).toHaveAttribute("href", "/fr/docs/mastery-and-scoring");
    });
  });
});
