import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { BlogPostPage } from "./BlogPostPage.js";

function renderAt(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/blog/${id}`]}>
      <Routes>
        <Route path="/blog/:id" element={<BlogPostPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderAtLang(lang: "en" | "fr", id: string) {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/blog/${id}`]}>
      <Routes>
        <Route path="/:lang/blog/:id" element={<BlogPostPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("BlogPostPage", () => {
  it("renders a known post's title, date, and content", () => {
    renderAt("daily-practice-and-docs");
    expect(screen.getByText("2026-09-14")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /day 3: a smarter daily practice/i }),
    ).toBeInTheDocument();
  });

  it("shows a not-found state with a link back to /blog for an unknown id", () => {
    renderAt("does-not-exist");
    expect(screen.getByText(/couldn't be found/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to blog/i })).toHaveAttribute("href", "/en/blog");
  });

  describe("French localization (028-french-localization)", () => {
    it("shows the French not-found state with a link back to /fr/blog for an unknown id", () => {
      renderAtLang("fr", "does-not-exist");
      expect(screen.getByText("Cet article est introuvable.")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Retour au blog" })).toHaveAttribute(
        "href",
        "/fr/blog",
      );
    });
  });
});
