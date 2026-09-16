import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { skillsFrameworkDomains } from "../../domain/curriculum/skillsFramework.js";
import { CompetencyReference } from "./CompetencyReference.js";

function renderWithRouter() {
  return render(
    <MemoryRouter>
      <CompetencyReference />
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
});
