import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { skillsFrameworkDomains } from "../../skillsFramework.js";
import { CompetencyReference } from "./CompetencyReference.js";

describe("CompetencyReference", () => {
  it("lists every subject, collapsed by default (no `open` attribute)", () => {
    const { container } = render(<CompetencyReference />);

    for (const domain of skillsFrameworkDomains) {
      expect(screen.getByText(domain.label)).toBeInTheDocument();
    }

    const subjectDetails = container.querySelectorAll("details.competency-subject");
    expect(subjectDetails.length).toBe(skillsFrameworkDomains.length);
    for (const details of subjectDetails) {
      expect(details.hasAttribute("open")).toBe(false);
    }
  });

  it("marks mathematics as tracked and another subject as reference-only", () => {
    render(<CompetencyReference />);

    const mathematicsSubject = screen.getByText("Mathematics").closest("details");
    expect(mathematicsSubject).not.toBeNull();
    expect(mathematicsSubject!.querySelector(".competency-badge-tracked")).toHaveTextContent(
      "Tracked in this app",
    );

    const geographySubject = screen.getByText("Geography").closest("details");
    expect(geographySubject).not.toBeNull();
    expect(geographySubject!.querySelector(".competency-badge-reference")).toHaveTextContent(
      "Reference only",
    );
  });

  it("reveals grade-tiered skills for a subject once expanded, in grade order, skipping empty tiers", () => {
    render(<CompetencyReference />);

    const mathematicsSummary = screen.getByText("Mathematics");
    mathematicsSummary.closest("details")!.setAttribute("open", "");

    expect(screen.getByText("Knows all number bonds within 10 by heart.")).toBeInTheDocument();

    const tierLabels = mathematicsSummary
      .closest("details")!
      .querySelectorAll(".competency-tier-label");
    const labels = Array.from(tierLabels).map((el) => el.textContent);
    expect(labels).toEqual([
      "Pre-school baseline",
      "Grade 1",
      "Grade 2",
      "Grade 3",
      "Grade 4",
      "Grade 5",
    ]);

    // Digital Literacy & Technology has no Pre-school baseline items in the source framework.
    const digitalSummary = screen.getByText("Digital Literacy");
    digitalSummary.closest("details")!.setAttribute("open", "");
    const digitalTierLabels = Array.from(
      digitalSummary.closest("details")!.querySelectorAll(".competency-tier-label"),
    ).map((el) => el.textContent);
    expect(digitalTierLabels).not.toContain("Pre-school baseline");
  });
});
