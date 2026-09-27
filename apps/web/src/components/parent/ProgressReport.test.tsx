import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { MathematicsAreaProgress } from "../../radar/mathematicsRadar.js";
import { ProgressReport } from "./ProgressReport.js";

function area(areaKey: string, label: string, pct: number): MathematicsAreaProgress {
  return {
    areaKey,
    nameKey: `test.${areaKey}`,
    label,
    status: "tracked",
    currentPercentage: pct,
    targetPercentage: 100,
  };
}

const today = new Date(2026, 8, 27);

describe("ProgressReport", () => {
  it("shows a no-results message and no lists when nothing is practised", () => {
    render(
      <ProgressReport mathematicsAreaProgress={[area("a", "Addition", 0)]} grade={2} today={today} />,
    );
    expect(screen.getByText(/No results yet/)).toBeTruthy();
    expect(screen.queryByText("Doing well")).toBeNull();
  });

  it("lists strengths and work-on areas with grade and overall score", () => {
    render(
      <ProgressReport
        mathematicsAreaProgress={[area("a", "Addition", 90), area("b", "Fractions", 30)]}
        grade={3}
        today={today}
      />,
    );
    expect(screen.getByText(/Grade 3/)).toBeTruthy();
    expect(screen.getByText("Overall: 60%")).toBeTruthy();
    expect(screen.getByText("Addition")).toBeTruthy();
    expect(screen.getByText("Fractions")).toBeTruthy();
  });

  it("says the grade is not set when unknown", () => {
    render(<ProgressReport mathematicsAreaProgress={[area("a", "Addition", 0)]} grade={null} today={today} />);
    expect(screen.getByText(/Grade not set/)).toBeTruthy();
  });
});
