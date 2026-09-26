import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { skillsFrameworkDomains } from "../../domain/curriculum/skillsFramework.js";
import { getLoadedSubjectModule, getSubjectLoadState } from "../../domain/session/subjectLoader.js";
import { resolveContent } from "../../i18n/contentStrings.js";
import { CompetencyReference } from "./CompetencyReference.js";

function renderWithRouter() {
  return render(
    <MemoryRouter>
      <CompetencyReference />
    </MemoryRouter>,
  );
}

function renderAtLang(lang: "en" | "fr") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/parent`]}>
      <Routes>
        <Route path="/:lang/*" element={<CompetencyReference />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("CompetencyReference", () => {
  it("keeps the heading and intro paragraph (FR-010)", () => {
    renderWithRouter();

    expect(screen.getByRole("heading", { name: "What your child will learn" })).toBeInTheDocument();
    expect(
      screen.getByText(/A subject-by-subject, grade-by-grade reference of the skills/),
    ).toBeInTheDocument();
  });

  it("no longer renders the old expandable subject-by-subject list (FR-011)", () => {
    const { container } = renderWithRouter();

    expect(container.querySelectorAll("details.competency-subject").length).toBe(0);
    expect(container.querySelector(".competency-subject-list")).toBeNull();
  });

  it("links to every subject's own page (FR-012)", () => {
    renderWithRouter();

    for (const domain of skillsFrameworkDomains) {
      const link = screen.getByRole("link", { name: domain.label });
      expect(link).toHaveAttribute("href", `/en/subjects/${domain.domainKey}`);
    }
  });

  it("links to /subjects/mathematics — the same subjectId real, runtime-loaded via subjectLoader.ts, not a static import (029-independent-deployment T039)", () => {
    renderWithRouter();

    expect(getSubjectLoadState("math")).toBe("ready");
    const mod = getLoadedSubjectModule("math");
    expect(mod?.subjectId).toBe("math");
    expect(mod?.competencies.length).toBeGreaterThan(0);

    const link = screen.getByRole("link", { name: "Mathematics" });
    expect(link).toHaveAttribute("href", "/en/subjects/mathematics");
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the heading, aria-label, and intro paragraph in French", () => {
      renderAtLang("fr");

      expect(
        screen.getByRole("heading", { name: "Ce que votre enfant va apprendre" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("region", { name: "Ce que votre enfant va apprendre" }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Une référence matière par matière, niveau par niveau/),
      ).toBeInTheDocument();
    });

    // someimprovements.md #13: link text is now the *translated* domain name (previously always
    // English `domain.label`, regardless of page language — the bug this test used to encode).
    it("links to every subject's own /fr/subjects/:id page, with the translated subject name", () => {
      renderAtLang("fr");

      for (const domain of skillsFrameworkDomains) {
        const translatedName = resolveContent(domain.nameKey, "fr", domain.label);
        const link = screen.getByRole("link", { name: translatedName });
        expect(link).toHaveAttribute("href", `/fr/subjects/${domain.domainKey}`);
      }
    });
  });
});
