import { useMemo } from "react";

import { resolveContent } from "../../i18n/contentStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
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
  const { t, lang } = useTranslation();
  const skillMap = useMemo(
    () => computeWholeChildSkillMap(mathematicsAreaProgress),
    [mathematicsAreaProgress],
  );

  const axes: RadarChartAxis[] = skillMap.map((domain) => ({
    key: domain.domainKey,
    label: resolveContent(domain.nameKey, lang, domain.label),
    current: domain.currentPercentage,
    target: domain.targetPercentage,
    state: domain.status,
  }));

  return (
    <div>
      <h3>{t("wholeChildRadar.heading")}</h3>
      <p>{t("wholeChildRadar.intro")}</p>
      <RadarChart axes={axes} />
    </div>
  );
}
