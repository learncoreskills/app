import { resolveContent } from "../../i18n/contentStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { MathematicsAreaProgress } from "../../radar/mathematicsRadar.js";
import { RadarChart, type RadarChartAxis } from "./RadarChart.js";

export interface MathematicsRadarProps {
  progress: MathematicsAreaProgress[];
}

/**
 * Renders the mathematics radar chart (012-progression-radar-chart User Story 1): one axis per
 * `curriculum.ts` mathematics area, current mastery plotted against a 100% target. Thin
 * presentational wrapper — `progress` is computed by the caller (`AdvancementReport`, via
 * `computeMathematicsAreaProgress`) and shared with `WholeChildRadar`, which needs the same
 * array (contracts/screen-flow.md, data-model.md).
 */
export function MathematicsRadar({ progress }: MathematicsRadarProps) {
  const { t, lang } = useTranslation();
  const axes: RadarChartAxis[] = progress.map((area) => ({
    key: area.areaKey,
    label: resolveContent(area.nameKey, lang, area.label),
    current: area.currentPercentage,
    target: area.status === "tracked" ? area.targetPercentage : null,
    state: area.status,
  }));

  return (
    <div>
      <h3>{t("mathematicsRadar.heading")}</h3>
      <RadarChart axes={axes} />
    </div>
  );
}
