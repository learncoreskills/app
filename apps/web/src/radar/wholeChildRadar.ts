import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import type { MathematicsAreaProgress } from "./mathematicsRadar.js";

export interface WholeChildSkillMapEntry {
  domainKey: string;
  nameKey: string;
  label: string;
  status: "tracked" | "not-tracked-yet";
  currentPercentage: number | null;
  /** 100 for a tracked domain once the grade is known; null otherwise (046: unknown grade). */
  targetPercentage: 100 | null;
}

/**
 * Computes the whole-child radar's 20 domain entries (012-progression-radar-chart User Story 3;
 * Constitution v1.5.0 illustrative-only exception). Deliberately takes only the mathematics
 * radar's already-computed result, never raw competencies/signals/grade — this is what makes it
 * impossible, at the type level, for a non-mathematics domain to ever gain a real computed value
 * (contracts/radar-chart-component.md).
 */
export function computeWholeChildSkillMap(
  mathematicsAreaProgress: MathematicsAreaProgress[],
): WholeChildSkillMapEntry[] {
  const trackedMathAreas = mathematicsAreaProgress.filter(
    (area) => area.status === "tracked" && area.currentPercentage !== null,
  );
  const overallMathematicsPercentage =
    trackedMathAreas.length === 0
      ? 0
      : trackedMathAreas.reduce((sum, area) => sum + (area.currentPercentage ?? 0), 0) /
        trackedMathAreas.length;

  // 046: with an unknown grade every math area carries a null target, so no expected shape either.
  const gradeKnown = mathematicsAreaProgress.some((area) => area.targetPercentage !== null);

  return skillsFrameworkDomains.map((domain) => {
    if (domain.domainKey === "mathematics") {
      return {
        domainKey: domain.domainKey,
        nameKey: domain.nameKey,
        label: domain.label,
        status: "tracked",
        currentPercentage: overallMathematicsPercentage,
        targetPercentage: gradeKnown ? 100 : null,
      };
    }

    return {
      domainKey: domain.domainKey,
      nameKey: domain.nameKey,
      label: domain.label,
      status: "not-tracked-yet",
      currentPercentage: null,
      targetPercentage: null,
    };
  });
}
