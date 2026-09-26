import { useMemo } from "react";

import { allCompetencies } from "../../domain/curriculum/curriculum.js";
import { useChildGrade } from "../../hooks/useChildGrade.js";
import { useMastery } from "../../hooks/useMastery.js";
import { useMasterySignals } from "../../hooks/useMasterySignals.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { computeMathematicsAreaProgress } from "../../radar/mathematicsRadar.js";
import { deriveSkillTableRows } from "../../report/skillTable.js";
import { BirthYearInput } from "../BirthYearInput.js";
import { MathematicsRadar } from "./MathematicsRadar.js";
import { SkillMasteryTable } from "./SkillMasteryTable.js";
import { WholeChildRadar } from "./WholeChildRadar.js";

export interface AdvancementReportProps {
  childId: string;
}

/**
 * Parent-facing per-competency mastery view (FR-002) — reuses the same mastery computation
 * TopicMasteryTags already shows on the child-facing screen, no new mastery logic. Shows a
 * "no progress yet" state (FR-003) when nothing has been attempted, instead of a bare 0% — this
 * takes precedence over the grade prompt below (contracts/screen-flow.md): there is nothing for
 * either radar chart to plot yet regardless of grade.
 *
 * `useMastery` returns one entry per known competency (012-progression-radar-chart); this
 * component's own text still reports only mental addition, unchanged from before that
 * generalization — the radar charts (added alongside this text, not replacing it) are what
 * consume the rest of the array.
 *
 * 017-baseline-mastery-tracking FR-009/FR-010: also gates the radar charts (not the skill table,
 * which already omits unattempted competencies on its own) behind a per-selected-grade "any
 * attempts yet" check, so a grade with real applicable competencies but zero attempts shows an
 * explicit message instead of every area rendering a misleading 0%.
 */
export function AdvancementReport({ childId }: AdvancementReportProps) {
  const { t, lang } = useTranslation();
  const allMastery = useMastery(childId);
  // "math.addition.mental" is mentalAdditionCompetency's stable id (subjects/mathematics/src/
  // curriculum.ts) — referenced by its known string id rather than the competency object itself,
  // since the framework no longer statically imports mathematics-specific competency constants
  // (029-independent-deployment: mathematics is now an independently-loaded subject).
  const mastery = allMastery?.find((m) => m.competencyId === "math.addition.mental") ?? null;
  const { currentGrade, birthYear, setBirthYear } = useChildGrade(childId);
  const readMasterySignals = useMasterySignals();

  // Shared with WholeChildRadar below (data-model.md: the whole-child map's mathematics axis
  // reuses this same computation rather than re-deriving it) — computed here, once, whenever a
  // grade is set, regardless of which of the two radar charts end up rendering it.
  const mathematicsAreaProgress = useMemo(() => {
    if (currentGrade === null) return null;
    return computeMathematicsAreaProgress(allCompetencies, readMasterySignals(childId), currentGrade);
  }, [childId, currentGrade]);

  // 016-advancement-report-table: the skill table (unlike the mental-addition text above, which
  // stays scoped to that one competency) must show up whenever ANY competency has been attempted
  // — a child who has only practiced, say, subtraction still has real progress to show.
  const skillTableRows = useMemo(
    () => deriveSkillTableRows(allCompetencies, allMastery ?? [], lang),
    [allMastery, lang],
  );
  const hasAnyProgress = skillTableRows.length > 0 || (mastery !== null && mastery.grades.some((grade) => grade.percentage !== "not-started"));

  // 017-baseline-mastery-tracking FR-009/FR-010: distinct from the `hasAnyProgress` gate above
  // (which is global, across every grade), and distinct from computeMathematicsAreaProgress's own
  // "not-applicable-at-grade" status (a grade with zero applicable competencies, e.g. G2-G5 today
  // for the four mental-arithmetic competencies, which correctly keeps rendering "not yet
  // applicable" per area, unaffected by this) — this covers the one remaining gap: a grade *with*
  // applicable competencies where none of them have been attempted yet, which would otherwise
  // render every one of that grade's radar areas as a false 0% instead of an explicit no-data
  // state (e.g. a fresh profile selecting "P" for the first time).
  const shouldShowNoBaselineDataMessage = useMemo(() => {
    if (currentGrade === null || allMastery === null) return false;
    const competenciesAtGrade = allCompetencies.filter((c) => c.targetGrade === currentGrade);
    if (competenciesAtGrade.length === 0) return false;
    const hasAnyAttempt = competenciesAtGrade.some((competency) => {
      const competencyMastery = allMastery.find((m) => m.competencyId === competency.id);
      return (
        competencyMastery !== undefined &&
        competencyMastery.grades.some((grade) => grade.percentage !== "not-started")
      );
    });
    return !hasAnyAttempt;
  }, [allMastery, currentGrade]);

  if (!hasAnyProgress) {
    return (
      <div className="card">
        <h2>{t("advancementReport.heading")}</h2>
        <p>{t("advancementReport.noProgressYet")}</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>{t("advancementReport.heading")}</h2>
      {mastery !== null && mastery.grades.some((grade) => grade.percentage !== "not-started") && (
        <p>{t("advancementReport.masteryPercent", { percent: Math.round(mastery.percentage) })}</p>
      )}
      <BirthYearInput currentGrade={currentGrade} birthYear={birthYear} onSave={setBirthYear} />
      {mathematicsAreaProgress !== null &&
        (shouldShowNoBaselineDataMessage ? (
          <p>{t("advancementReport.noBaselineData")}</p>
        ) : (
          <>
            <MathematicsRadar progress={mathematicsAreaProgress} />
            <WholeChildRadar mathematicsAreaProgress={mathematicsAreaProgress} />
          </>
        ))}
      {skillTableRows.length > 0 && <SkillMasteryTable rows={skillTableRows} />}
    </div>
  );
}
