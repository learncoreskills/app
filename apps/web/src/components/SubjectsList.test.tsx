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
  // someimprovements.md (#6): the "coming soon" card is grayed out but every domain in it is now
  // a real, clickable link to its subject page (which itself shows a "coming soon" state) rather
  // than inert preview text.
  it("shows a link for Mathematics and a clickable (grayed-out) link for every other domain (someimprovements.md #6)", () => {
    render(
      <MemoryRouter>
        <SubjectsList />
      </MemoryRouter>,
    );

    const mathDomain = skillsFrameworkDomains.find((d) => d.domainKey === "mathematics")!;
    const otherDomains = skillsFrameworkDomains.filter((d) => d.domainKey !== "mathematics");

    expect(screen.getAllByRole("link")).toHaveLength(1 + otherDomains.length);
    const link = screen.getByRole("link", { name: subjectLabelFor(mathDomain.domainKey) });
    expect(link).toHaveAttribute("href", `/en/subjects/${mathDomain.domainKey}`);

    for (const domain of otherDomains) {
      const domainLink = screen.getByRole("link", { name: subjectLabelFor(domain.domainKey) });
      expect(domainLink).toHaveAttribute("href", `/en/subjects/${domain.domainKey}`);
      expect(domainLink).toHaveClass("disabled-subject");
    }
  });

  it("describes the Mathematics subject (intro + description text) for first-time visitors and SEO", () => {
    render(
      <MemoryRouter>
        <SubjectsList />
      </MemoryRouter>,
    );

    expect(screen.getByText(/grade-by-grade syllabus/)).toBeInTheDocument();
    expect(screen.getByText(/Build solid maths foundations/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Mathematics" })).toBeInTheDocument();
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
        screen.getByText(/Le programme de chacune des matières/),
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
