import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { DocPage } from "./DocPage.js";

function renderAt(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/docs/${id}`]}>
      <Routes>
        <Route path="/docs/:id" element={<DocPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderAtLang(lang: "en" | "fr", id: string) {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/docs/${id}`]}>
      <Routes>
        <Route path="/:lang/docs/:id" element={<DocPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("DocPage", () => {
  it("renders a known document's content", () => {
    renderAt("003-mastery-engine");
    expect(screen.getByRole("heading", { name: /Mastery Engine/i })).toBeInTheDocument();
  });

  it("shows a not-found state with a link back to /docs for an unknown id", () => {
    renderAt("does-not-exist");
    expect(screen.getByText(/couldn't be found/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to documentation/i })).toHaveAttribute(
      "href",
      "/en/docs",
    );
  });

  describe("French localization (028-french-localization)", () => {
    it("shows the French not-found state with a link back to /fr/docs for an unknown id", () => {
      renderAtLang("fr", "does-not-exist");
      expect(screen.getByText("Ce document est introuvable.")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Retour à la documentation" })).toHaveAttribute(
        "href",
        "/fr/docs",
      );
    });
  });
});
