import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { HomeIntro } from "./HomeIntro.js";

/** `HomeIntro` calls `useTranslation()` (needs router `:lang` context). */
function renderIntro(lang: "en" | "fr" = "en") {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/`]}>
      <Routes>
        <Route path="/:lang/*" element={<HomeIntro />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("HomeIntro", () => {
  it.each(["en", "fr"] as const)(
    "renders the headline, subheadline, and free statement as visible text (%s)",
    (lang) => {
      renderIntro(lang);

      const headline =
        lang === "en"
          ? "Free practice for every core skill before middle school"
          : "Pratique gratuite de toutes les compétences de base avant le collège";
      const freeStatement =
        lang === "en"
          ? "It's completely free — no signup and no payment required."
          : "C'est entièrement gratuit — aucune inscription, aucun paiement requis.";

      expect(screen.getByText(headline)).toBeInTheDocument();
      expect(screen.getByText(freeStatement)).toBeInTheDocument();

      // No raw translation-key strings should ever appear as literal rendered text.
      expect(screen.queryByText("homeIntro.headline", { exact: false })).not.toBeInTheDocument();
      expect(screen.queryByText(/homeIntro\./)).not.toBeInTheDocument();
    },
  );

  it.each(["en", "fr"] as const)(
    "says progress can be moved for free and promises no paid feature (%s)",
    (lang) => {
      renderIntro(lang);
      const note = document.querySelector(".home-intro-sync-note");
      expect(note).toBeInTheDocument();
      expect(note?.textContent).toMatch(lang === "en" ? /export and import/ : /export et import/);
      expect(note?.textContent).not.toMatch(/homeIntro\./);
      expect(note?.textContent).not.toMatch(/fee|coût/);
    },
  );

  // 040-homepage-firstvisit-content User Story 2: at least 5 distinct, grade-labeled syllabus
  // teaser topics render as visible text (data-model.md's curated P/G1 shortlist).
  it.each(["en", "fr"] as const)(
    "renders at least 5 distinct grade-labeled teaser topics (%s)",
    (lang) => {
      renderIntro(lang);

      const expectedTopics =
        lang === "en"
          ? [
              { grade: "Kindergarten", name: "Counting to 20" },
              { grade: "Kindergarten", name: "Subitizing to 5" },
              { grade: "Kindergarten", name: "Concrete Addition & Subtraction" },
              { grade: "Kindergarten", name: "Shape Recognition" },
              { grade: "Grade 1", name: "Mental Addition" },
              { grade: "Grade 1", name: "Mental Subtraction" },
              { grade: "Grade 1", name: "Skip Counting" },
            ]
          : [
              { grade: "Maternelle", name: "Compter jusqu'à 20" },
              { grade: "Maternelle", name: "Reconnaître jusqu'à 5 d'un coup d'œil" },
              { grade: "Maternelle", name: "Addition et soustraction concrètes" },
              { grade: "Maternelle", name: "Reconnaissance des formes" },
              { grade: "Niveau 1", name: "Addition mentale" },
              { grade: "Niveau 1", name: "Soustraction mentale" },
              { grade: "Niveau 1", name: "Compter de N en N" },
            ];

      expect(expectedTopics.length).toBeGreaterThanOrEqual(5);

      for (const { grade, name } of expectedTopics) {
        const item = screen.getByText((_, element) => {
          if (element?.tagName.toLowerCase() !== "li") return false;
          const text = element.textContent ?? "";
          return text.includes(grade) && text.includes(name);
        });
        expect(item).toBeInTheDocument();
      }
    },
  );

  // 040-homepage-firstvisit-content User Story 3: a short how-it-works/FAQ block is visible,
  // answering what the site is / how to start, in both languages.
  it.each(["en", "fr"] as const)(
    "renders the how-it-works/FAQ block as visible text (%s)",
    (lang) => {
      renderIntro(lang);

      const howItWorksHeading = lang === "en" ? "How it works" : "Comment ça marche";
      const howItWorksBody =
        lang === "en"
          ? "Add a child below (just a name, no account needed), pick a grade, and start practicing."
          : "Ajoutez un enfant ci-dessous (juste un prénom, aucun compte requis), choisissez un niveau,";

      expect(screen.getByText(howItWorksHeading)).toBeInTheDocument();
      expect(screen.getByText((_, element) => {
        if (element?.tagName.toLowerCase() !== "p") return false;
        const text = element.textContent ?? "";
        return text.includes(howItWorksBody);
      })).toBeInTheDocument();

      // No raw translation-key strings should ever appear as literal rendered text.
      expect(screen.queryByText(/homeIntro\./)).not.toBeInTheDocument();
    },
  );
});
