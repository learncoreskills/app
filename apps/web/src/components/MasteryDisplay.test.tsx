import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MasteryDisplay } from "./MasteryDisplay.js";

describe("MasteryDisplay", () => {
  it("shows 0% when mastery is null", () => {
    render(<MasteryDisplay mastery={null} />);
    expect(screen.getByText("0%")).toBeInTheDocument();
  });

  it("shows the rounded percentage from a CompetencyMastery", () => {
    render(
      <MasteryDisplay
        mastery={{ competencyId: "math.addition.mental", percentage: 87.6, grades: [] }}
      />,
    );
    expect(screen.getByText("88%")).toBeInTheDocument();
  });
});
