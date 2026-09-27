import type { Competency } from "@learncoreskills/competency-model";
import { computeCompetencyMastery } from "@learncoreskills/mastery-engine";
import type { MasterySignal } from "@learncoreskills/plugin-engine";
import type { SchoolGrade } from "@learncoreskills/profiles";

import { getMathematicsAreaForCompetency, mathematicsAreas } from "../domain/curriculum/curriculum.js";

export interface MathematicsAreaProgress {
  areaKey: string;
  nameKey: string;
  label: string;
  status: "tracked" | "not-applicable-at-grade";
  /** Present only when status is "tracked". */
  currentPercentage: number | null;
  /** 100 — full mastery of the current grade's expected competencies (012 spec FR-004) — or null
   *  when the child's grade is unknown, so no expected shape can be drawn (046 FR-008). */
  targetPercentage: 100 | null;
}

/**
 * 046-parent-progression-overview: `currentGrade` may be null (child has neither a birth year nor
 * a legacy grade). Every area is then "tracked" at 0% with no expected shape, so the chart still
 * renders instead of being hidden.
 *
 * Computes one entry per `curriculum.ts` mathematics area for the mathematics radar
 * (012-progression-radar-chart data-model.md). Pure — same inputs always produce the same output
 * (Constitution Principle VI). Only meaningful when `currentGrade` is non-null; callers gate on
 * that themselves (contracts/radar-chart-component.md) before calling this.
 */
export function computeMathematicsAreaProgress(
  competencies: Competency[],
  masterySignals: MasterySignal[],
  currentGrade: SchoolGrade | null,
): MathematicsAreaProgress[] {
  if (currentGrade === null) {
    return mathematicsAreas.map((area) => ({
      areaKey: area.areaKey,
      nameKey: area.nameKey,
      label: area.label,
      status: "tracked",
      currentPercentage: 0,
      targetPercentage: null,
    }));
  }

  return mathematicsAreas.map((area) => {
    const matching = competencies.filter(
      (c) => getMathematicsAreaForCompetency(c) === area.areaKey && c.targetGrade === currentGrade,
    );

    if (matching.length === 0) {
      return {
        areaKey: area.areaKey,
        nameKey: area.nameKey,
        label: area.label,
        status: "not-applicable-at-grade",
        currentPercentage: null,
        targetPercentage: 100,
      };
    }

    const percentages = matching.map(
      (c) => computeCompetencyMastery(masterySignals, c).percentage,
    );
    const average = percentages.reduce((sum, p) => sum + p, 0) / percentages.length;

    return {
      areaKey: area.areaKey,
      nameKey: area.nameKey,
      label: area.label,
      status: "tracked",
      currentPercentage: average,
      targetPercentage: 100,
    };
  });
}
