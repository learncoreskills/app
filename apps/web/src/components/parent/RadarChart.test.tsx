import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RadarChart, type RadarChartAxis } from "./RadarChart.js";

const trackedAxis: RadarChartAxis = {
  key: "addition",
  label: "Addition",
  current: 80,
  target: 100,
  state: "tracked",
};

const notApplicableAxis: RadarChartAxis = {
  key: "fractions",
  label: "Fractions",
  current: null,
  target: null,
  state: "not-applicable-at-grade",
};

const notTrackedAxis: RadarChartAxis = {
  key: "science",
  label: "Science",
  current: null,
  target: null,
  state: "not-tracked-yet",
};

function manyAxes(count: number): RadarChartAxis[] {
  return Array.from({ length: count }, (_, i) => ({
    key: `axis-${i}`,
    label: `Axis ${i}`,
    current: null,
    target: null,
    state: "not-tracked-yet" as const,
  }));
}

describe("RadarChart", () => {
  it("renders one spoke/label per axis", () => {
    const axes = [trackedAxis, notApplicableAxis, notTrackedAxis];
    render(<RadarChart axes={axes} />);
    for (const axis of axes) {
      expect(screen.getAllByText(axis.label).length).toBeGreaterThan(0);
    }
  });

  it("exposes a tracked axis's current and target values as accessible text", () => {
    render(<RadarChart axes={[trackedAxis, notApplicableAxis, notTrackedAxis]} />);
    expect(screen.getByText("Addition: 80% (target 100%)")).toBeInTheDocument();
  });

  it("never renders a numeric percentage for a non-tracked axis, and names its placeholder state", () => {
    render(<RadarChart axes={[trackedAxis, notApplicableAxis, notTrackedAxis]} />);
    expect(screen.getByText("Fractions: not yet applicable at this grade")).toBeInTheDocument();
    expect(screen.getByText("Science: not tracked yet")).toBeInTheDocument();
    expect(screen.queryByText(/Fractions.*\d+%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Science.*\d+%/)).not.toBeInTheDocument();
  });

  it("falls back to a plain list without throwing when there are fewer than 3 axes", () => {
    expect(() => render(<RadarChart axes={[trackedAxis, notApplicableAxis]} />)).not.toThrow();
    expect(screen.getByText("Addition: 80% (target 100%)")).toBeInTheDocument();
  });

  it("renders correctly with a larger number of axes (whole-child scale)", () => {
    expect(() => render(<RadarChart axes={[trackedAxis, ...manyAxes(19)]} />)).not.toThrow();
    expect(screen.getAllByText(/Axis \d+/).length).toBeGreaterThanOrEqual(19);
  });
});
