import { resolveContent } from "../../i18n/contentStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { GRADE_LEVELS, type MathematicsAreaProgress } from "../../radar/mathematicsRadar.js";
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
  const scale = GRADE_LEVELS.length;
  const toPercent = (position: number): number => (position / scale) * 100;
  const axes: RadarChartAxis[] = progress.map((area) => {
    const hasLevels = area.levelPosition != null;
    return {
      key: area.areaKey,
      label: resolveContent(area.nameKey, lang, area.label),
      current: hasLevels ? toPercent(area.levelPosition!) : area.currentPercentage,
      target:
        area.status !== "tracked"
          ? null
          : hasLevels
            ? area.targetLevelPosition != null
              ? toPercent(area.targetLevelPosition)
              : null
            : area.targetPercentage,
      state: area.status,
      textCurrent: area.currentPercentage,
      textTarget: area.status === "tracked" ? area.targetPercentage : null,
    };
  });
  const rings = GRADE_LEVELS.map((grade, i) => ({
    label: grade === "P" ? "P" : `G${grade}`,
    percent: toPercent(i + 1),
  }));

  return (
    <div>
      <h3>{t("mathematicsRadar.heading")}</h3>
      <RadarChart axes={axes} rings={rings} />
    </div>
  );
}
