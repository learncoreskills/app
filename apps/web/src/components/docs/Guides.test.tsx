import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("../../content/loadGuides.js", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../content/loadGuides.js")>();
  const mk = (slug: string, lang: string, category: string, order: number, title: string, summary: string) =>
    `---\ntitle: "${title}"\nsummary: "${summary}"\nlang: ${lang}\nslug: ${slug}\ncategory: ${category}\norder: ${order}\n---\nSome body text for ${slug}.\n`;
  const guides = real.buildGuides({
    a: mk("first-steps", "en", "start", 1, "First steps", "Set up a profile"),
    b: mk("practice-tips", "en", "practise", 1, "Practice tips", "Short daily sessions"),
    c: mk("privacy-basics", "en", "privacy", 1, "Privacy basics", "What stays on your device"),
    d: mk("first-steps", "fr", "start", 1, "Premiers pas", "Créer un profil"),
  });
  return {
    ...real,
    listGuides: (lang: "en" | "fr") => real.listGuides(lang, guides),
    getGuideOrFallback: (slug: string, lang: "en" | "fr") => real.getGuideOrFallback(slug, lang, guides),
    neighbours: (slug: string, lang: "en" | "fr") => real.neighbours(slug, lang, guides),
  };
});

import { DocPage } from "./DocPage.js";
import { DocsIndex } from "./DocsIndex.js";

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/:lang/docs" element={<DocsIndex />} />
        <Route path="/:lang/docs/:id" element={<DocPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Help center index", () => {
  it("groups guides by category with chips, reading time and links", () => {
    renderApp("/en/docs");
    expect(screen.getByRole("heading", { level: 1, name: "Help center" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Getting started" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "First steps" })).toHaveAttribute("href", "/en/docs/first-steps");
    expect(screen.getAllByText("1 min read").length).toBe(3);
  });

  it("filters by title and summary as the user types, and reports no results", () => {
    renderApp("/en/docs");
    const box = screen.getByRole("searchbox", { name: "Search the guides" });
    fireEvent.change(box, { target: { value: "device" } });
    expect(screen.getByRole("link", { name: "Privacy basics" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "First steps" })).not.toBeInTheDocument();
    fireEvent.change(box, { target: { value: "zzz" } });
    expect(screen.getByRole("status")).toHaveTextContent("No guide matches your search.");
  });

  it("keeps the project records in a collapsed section", () => {
    renderApp("/en/docs");
    const summary = screen.getByText("Project records (for developers)");
    expect(summary.closest("details")).not.toHaveAttribute("open");
  });

  it("is localised in French", () => {
    renderApp("/fr/docs");
    expect(screen.getByRole("link", { name: "Premiers pas" })).toHaveAttribute("href", "/fr/docs/first-steps");
    expect(screen.getByText("Documents du projet (pour les développeurs)")).toBeInTheDocument();
  });
});

describe("Guide page", () => {
  it("renders breadcrumb, h1, lede, body and previous/next links", () => {
    renderApp("/en/docs/practice-tips");
    expect(screen.getByRole("heading", { level: 1, name: "Practice tips" })).toBeInTheDocument();
    expect(screen.getByText("Short daily sessions")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent("Help");
    expect(screen.getByText(/Some body text for practice-tips/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Previous guide/ })).toHaveAttribute("href", "/en/docs/first-steps");
    expect(screen.getByRole("link", { name: /Next guide/ })).toHaveAttribute("href", "/en/docs/privacy-basics");
    expect(screen.getByRole("link", { name: "Back to all guides" })).toHaveAttribute("href", "/en/docs");
    expect(document.title).toBe("Practice tips");
  });

  it("omits previous on the first guide and next on the last", () => {
    const { unmount } = renderApp("/en/docs/first-steps");
    expect(screen.queryByRole("link", { name: /Previous guide/ })).not.toBeInTheDocument();
    unmount();
    renderApp("/en/docs/privacy-basics");
    expect(screen.queryByRole("link", { name: /Next guide/ })).not.toBeInTheDocument();
  });

  it("does not show a guide under the wrong language", () => {
    renderApp("/fr/docs/practice-tips");
    expect(screen.queryByRole("heading", { level: 1, name: "Practice tips" })).not.toBeInTheDocument();
  });
});
