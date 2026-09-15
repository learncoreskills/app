import { useMemo } from "react";

import { computeWholeChildSkillMap } from "../../radar/wholeChildRadar.js";
import type { MathematicsAreaProgress } from "../../radar/mathematicsRadar.js";
import { RadarChart, type RadarChartAxis } from "./RadarChart.js";

export interface WholeChildRadarProps {
  mathematicsAreaProgress: MathematicsAreaProgress[];
}

/**
 * Renders the illustrative whole-child radar chart (012-progression-radar-chart User Story 3;
 * Constitution v1.5.0 exception): one axis per `skillsFramework.ts` domain. Takes the mathematics
 * radar's already-computed result as its only input — see `computeWholeChildSkillMap`'s doc
 * comment for why that's a deliberate boundary, not an implementation detail.
 */
export function WholeChildRadar({ mathematicsAreaProgress }: WholeChildRadarProps) {
  const skillMap = useMemo(
    () => computeWholeChildSkillMap(mathematicsAreaProgress),
    [mathematicsAreaProgress],
  );

  const axes: RadarChartAxis[] = skillMap.map((domain) => ({
    key: domain.domainKey,
    label: domain.label,
    current: domain.currentPercentage,
    target: domain.targetPercentage,
    state: domain.status,
  }));

  return (
    <div>
      <h3>Whole-child skill map</h3>
      <p>
        An illustrative map of the full primary-skills framework. Only mathematics is tracked
        today — every other area will show real progress once the app supports it.
      </p>
      <RadarChart axes={axes} />
    </div>
  );
}
