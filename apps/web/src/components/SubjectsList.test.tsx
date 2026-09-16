import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import { subjectLabelFor } from "../domain/curriculum/subjectSyllabus.js";
import { SubjectsList } from "./SubjectsList.js";

describe("SubjectsList", () => {
  it("shows a link for every one of the 20 skills-framework domains (025-subject-syllabus-pages)", () => {
    render(
      <MemoryRouter>
        <SubjectsList />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole("link")).toHaveLength(skillsFrameworkDomains.length);
    for (const domain of skillsFrameworkDomains) {
      const link = screen.getByRole("link", { name: subjectLabelFor(domain.domainKey) });
      expect(link).toHaveAttribute("href", `/en/subjects/${domain.domainKey}`);
    }
  });
});
