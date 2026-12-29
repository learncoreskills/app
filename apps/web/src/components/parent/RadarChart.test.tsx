import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { RadarChart, type RadarChartAxis } from "./RadarChart.js";

function renderAtLang(lang: "en" | "fr", axes: RadarChartAxis[]) {
  return render(
    <MemoryRouter initialEntries={[`/${lang}/parent`]}>
      <Routes>
        <Route path="/:lang/*" element={<RadarChart axes={axes} />} />
      </Routes>
    </MemoryRouter>,
  );
}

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

  it("draws no expected shape and no target text for tracked axes with a null target (046)", () => {
    const noTarget = (key: string, label: string): RadarChartAxis => ({
      key,
      label,
      current: 0,
      target: null,
      state: "tracked",
    });
    const { container } = render(
      <RadarChart axes={[noTarget("a", "Addition"), noTarget("b", "Geometry"), noTarget("c", "Fractions")]} />,
    );
    expect(container.querySelector(".radar-chart-target-shape")).toBeNull();
    expect(container.querySelector(".radar-chart-current-shape")).not.toBeNull();
    expect(screen.getByText("Addition: 0%")).toBeInTheDocument();
  });

  it("falls back to a plain list without throwing when there are fewer than 3 axes", () => {
    expect(() => render(<RadarChart axes={[trackedAxis, notApplicableAxis]} />)).not.toThrow();
    expect(screen.getByText("Addition: 80% (target 100%)")).toBeInTheDocument();
  });

  it("renders correctly with a larger number of axes (whole-child scale)", () => {
    expect(() => render(<RadarChart axes={[trackedAxis, ...manyAxes(19)]} />)).not.toThrow();
    expect(screen.getAllByText(/Axis \d+/).length).toBeGreaterThanOrEqual(19);
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the chart's aria-label and per-axis descriptions in French", () => {
      renderAtLang("fr", [trackedAxis, notApplicableAxis, notTrackedAxis]);

      expect(screen.getByText("Addition : 80 % (objectif 100 %)")).toBeInTheDocument();
      expect(screen.getByText("Fractions : pas encore applicable à ce niveau")).toBeInTheDocument();
      expect(screen.getByText("Science : pas encore suivi")).toBeInTheDocument();
    });

    it("renders the fallback list's aria-label in French for fewer than 3 axes", () => {
      renderAtLang("fr", [trackedAxis, notApplicableAxis]);
      expect(screen.getByRole("list", { name: "Progression par catégorie" })).toBeInTheDocument();
    });
  });
});
