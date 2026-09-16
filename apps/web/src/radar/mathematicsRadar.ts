import type { Competency } from "@learncoreskills/competency-model";
import { computeCompetencyMastery } from "@learncoreskills/mastery-engine";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { getMathematicsAreaForCompetency, mathematicsAreas } from "../domain/curriculum/curriculum.js";

export interface MathematicsAreaProgress {
  areaKey: string;
  nameKey: string;
  label: string;
  status: "tracked" | "not-applicable-at-grade";
  /** Present only when status is "tracked". */
  currentPercentage: number | null;
  /** Always 100 — full mastery of the current grade's expected competencies (spec FR-004). */
  targetPercentage: 100;
}

/**
 * Computes one entry per `curriculum.ts` mathematics area for the mathematics radar
 * (012-progression-radar-chart data-model.md). Pure — same inputs always produce the same output
 * (Constitution Principle VI). Only meaningful when `currentGrade` is non-null; callers gate on
 * that themselves (contracts/radar-chart-component.md) before calling this.
 */
export function computeMathematicsAreaProgress(
  competencies: Competency[],
  masterySignals: MasterySignal[],
  currentGrade: "P" | 1 | 2 | 3 | 4 | 5,
): MathematicsAreaProgress[] {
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
