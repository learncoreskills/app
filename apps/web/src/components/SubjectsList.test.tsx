import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import { subjectLabelFor } from "../domain/curriculum/subjectSyllabus.js";
import { SubjectsList } from "./SubjectsList.js";

function jsonResponse(body: unknown): Response {
  return { ok: true, status: 200, json: async () => body } as Response;
}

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

  describe("runtime SubjectsIndex (029-independent-deployment, T023)", () => {
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('shows "no subjects available" when the SubjectsIndex loads with zero entries, without treating it as an error', async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => jsonResponse({ subjects: [], generatedAt: new Date().toISOString() })),
      );

      render(
        <MemoryRouter>
          <SubjectsList />
        </MemoryRouter>,
      );

      await waitFor(() =>
        expect(screen.getByText("No subjects available yet.")).toBeInTheDocument(),
      );
      expect(screen.queryByRole("link", { name: "Mathematics" })).not.toBeInTheDocument();
      expect(screen.queryByText(/error/i)).not.toBeInTheDocument();
    });

    it("keeps showing the Mathematics link when the SubjectsIndex fetch is unavailable (no visible behavior change, FR-010)", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => {
          throw new Error("network error");
        }),
      );

      render(
        <MemoryRouter>
          <SubjectsList />
        </MemoryRouter>,
      );

      expect(screen.getByRole("link", { name: "Mathematics" })).toBeInTheDocument();
      expect(screen.queryByText("No subjects available yet.")).not.toBeInTheDocument();
    });
  });
});
