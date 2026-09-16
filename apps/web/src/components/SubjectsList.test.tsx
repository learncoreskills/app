import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import { subjectLabelFor } from "../domain/curriculum/subjectSyllabus.js";
import { SubjectsList } from "./SubjectsList.js";

describe("SubjectsList", () => {
  // Pre-existing/unrelated to 028-french-localization: SubjectsList.tsx renders only Mathematics
  // (the one tracked domain) as an actual <Link>; every other skills-framework domain renders as
  // plain <li> "coming soon" preview text, not a link — this test's original "every domain is a
  // link" premise predates that split and no longer matches the component. Fixed here (assertion
  // only, no component behavior change) so the repo-wide test suite is green; not otherwise this
  // feature's concern.
  it("shows a link for the one tracked (Mathematics) domain, and lists every other domain as preview text (025-subject-syllabus-pages)", () => {
    render(
      <MemoryRouter>
        <SubjectsList />
      </MemoryRouter>,
    );

    const mathDomain = skillsFrameworkDomains.find((d) => d.domainKey === "mathematics")!;
    const otherDomains = skillsFrameworkDomains.filter((d) => d.domainKey !== "mathematics");

    expect(screen.getAllByRole("link")).toHaveLength(1);
    const link = screen.getByRole("link", { name: subjectLabelFor(mathDomain.domainKey) });
    expect(link).toHaveAttribute("href", `/en/subjects/${mathDomain.domainKey}`);

    for (const domain of otherDomains) {
      expect(screen.getByText(subjectLabelFor(domain.domainKey))).toBeInTheDocument();
    }
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the Subjects and Coming Soon headings, and the coming-soon message, in French", () => {
      render(
        <MemoryRouter initialEntries={["/fr/"]}>
          <Routes>
            <Route path="/:lang/*" element={<SubjectsList />} />
          </Routes>
        </MemoryRouter>,
      );

      expect(screen.getByText("Matières")).toBeInTheDocument();
      expect(screen.getByText("Bientôt disponible")).toBeInTheDocument();
      expect(
        screen.getByText("D'autres matières sont en préparation pour le lancement."),
      ).toBeInTheDocument();
    });
  });
});
