import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CompetencySubjectSection } from "./CompetencySubjectSection.js";

describe("CompetencySubjectSection", () => {
  it("renders only the tiers it was given, in the order given", () => {
    render(
      <CompetencySubjectSection
        domainKey="geography"
        label="Geography"
        isTracked={false}
        tiers={[
          { tier: "G1", tierLabel: "Grade 1", skills: ["Draws a rough plan of a room."] },
          { tier: "G3", tierLabel: "Grade 3", skills: ["Uses a scale bar to estimate a real distance on a map."] },
        ]}
      />,
    );

    expect(screen.getByText("Draws a rough plan of a room.")).toBeInTheDocument();
    expect(
      screen.getByText("Uses a scale bar to estimate a real distance on a map."),
    ).toBeInTheDocument();

    const tierLabels = Array.from(document.querySelectorAll(".competency-tier-label")).map(
      (el) => el.textContent,
    );
    expect(tierLabels).toEqual(["Grade 1", "Grade 3"]);
    expect(tierLabels).not.toContain("Grade 2");
  });

  it("shows the reference-only badge when not tracked", () => {
    render(
      <CompetencySubjectSection domainKey="music" label="Music" isTracked={false} tiers={[]} />,
    );

    expect(screen.getByText("Reference only — not tracked")).toBeInTheDocument();
    expect(screen.queryByText("Tracked in this app")).not.toBeInTheDocument();
  });

  it("shows the tracked badge for mathematics", () => {
    render(
      <CompetencySubjectSection
        domainKey="mathematics"
        label="Mathematics"
        isTracked={true}
        tiers={[]}
      />,
    );

    expect(screen.getByText("Tracked in this app")).toBeInTheDocument();
  });
});
