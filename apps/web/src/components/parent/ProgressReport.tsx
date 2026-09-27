import { useMemo } from "react";
import type { SchoolGrade } from "@learncoreskills/profiles";

import { resolveContent } from "../../i18n/contentStrings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import type { MathematicsAreaProgress } from "../../radar/mathematicsRadar.js";
import { deriveProgressSummary, type AreaRef } from "../../radar/progressSummary.js";

export interface ProgressReportProps {
  mathematicsAreaProgress: MathematicsAreaProgress[];
  grade: SchoolGrade | null;
  /** Injectable for deterministic tests; defaults to today. */
  today?: Date;
}

/**
 * 046-parent-progression-overview User Story 4: a plain school-report style summary per tracked
 * subject (today: mathematics), derived from the same area progress as the radars. Nothing is
 * stored, and with no practice it says so rather than inventing results.
 */
export function ProgressReport({ mathematicsAreaProgress, grade, today }: ProgressReportProps) {
  const { t, lang } = useTranslation();
  const summary = useMemo(
    () => deriveProgressSummary(mathematicsAreaProgress, grade),
    [mathematicsAreaProgress, grade],
  );

  const gradeText =
    grade === null ? t("progressReport.gradeUnknown") : t("practiceSession.gradeIndicator", { grade: String(grade) });
  const dateText = (today ?? new Date()).toLocaleDateString(lang);
  const areaName = (a: AreaRef) => resolveContent(a.nameKey, lang, a.label);

  const list = (items: AreaRef[]) =>
    items.length === 0 ? (
      <p>{t("progressReport.noneYet")}</p>
    ) : (
      <ul>
        {items.map((a) => (
          <li key={a.areaKey}>{areaName(a)}</li>
        ))}
      </ul>
    );

  return (
    <section className="progress-report" data-subject="math">
      <h3>{t("progressReport.heading")}</h3>
      <p>{t("progressReport.subtitle", { grade: gradeText, date: dateText })}</p>
      <p><strong>{t("mathematicsRadar.heading")}</strong></p>
      {!summary.hasData || summary.overallPercentage === null ? (
        <p>{t("progressReport.noResults")}</p>
      ) : (
        <>
          <p>{t("progressReport.overall", { percent: Math.round(summary.overallPercentage) })}</p>
          <h5>{t("progressReport.strengthsHeading")}</h5>
          {list(summary.strengths)}
          <h5>{t("progressReport.workOnHeading")}</h5>
          {list(summary.workOn)}
        </>
      )}
    </section>
  );
}
