import { useMemo } from "react";

import { isAliasedLegacyCompetency } from "../../domain/curriculum/aliasMap.js";
import { allCompetencies } from "../../domain/curriculum/curriculum.js";
import { useChildGrade } from "../../hooks/useChildGrade.js";
import { useMastery } from "../../hooks/useMastery.js";
import { useMasterySignals, useProgressHydrated } from "../../hooks/useMasterySignals.js";
import { useSubjectLoadState } from "../../hooks/useSubjectLoadState.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { computeMathematicsAreaProgress } from "../../radar/mathematicsRadar.js";
import { deriveReportTree } from "../../report/reportTree.js";
import { deriveSkillTableRows } from "../../report/skillTable.js";
import { BirthYearInput } from "../BirthYearInput.js";
import { MathematicsRadar } from "./MathematicsRadar.js";
import { ProgressReport } from "./ProgressReport.js";
import { SkillMasteryTable } from "./SkillMasteryTable.js";
import { WholeChildRadar } from "./WholeChildRadar.js";

export interface AdvancementReportProps {
  childId: string;
}

/**
 * Parent-facing progression view (046-parent-progression-overview). The whole-child and
 * mathematics radars are always rendered — a zero-state web shows the grade's expected shape, and
 * an unknown grade shows zero values with no target shape plus the birth-year prompt — instead of
 * hiding behind "no progress yet" / "no baseline data" gates. The mental-addition sentence and the
 * skill table stay conditional on real data (nothing is invented).
 *
 * `useMastery` returns one entry per known competency (012-progression-radar-chart); the text here
 * still reports only mental addition — the radars consume the rest.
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
  const hydrated = useProgressHydrated(childId);
  // The curriculum arrays (allCompetencies / mathematicsAreas) are filled in place once the
  // mathematics subject finishes loading, so the memos below must re-run on that transition —
  // otherwise a page opened before it loads keeps an empty area list and draws no web.
  const { module: mathModule } = useSubjectLoadState("math");
  // Alias-credited legacy competencies (e.g. math.addition.mental) are listed by their skills in the
  // skill table; the area and tree views still need them for their own per-area scores.
  const displayCompetencies = allCompetencies.filter((c) => !isAliasedLegacyCompetency(c.id));

  // Shared with WholeChildRadar below (data-model.md: the whole-child map's mathematics axis
  // reuses this same computation rather than re-deriving it). A null grade yields zero values with
  // no target shape.
  const mathematicsAreaProgress = useMemo(
    () => computeMathematicsAreaProgress(allCompetencies, readMasterySignals(childId), currentGrade),
    [childId, currentGrade, mathModule, readMasterySignals],
  );

  // 016-advancement-report-table: the skill table (unlike the mental-addition text, which stays
  // scoped to that one competency) shows up whenever ANY competency has been attempted — a child
  // who has only practiced, say, subtraction still has real progress to show.
  const skillTableRows = useMemo(
    () => deriveSkillTableRows(displayCompetencies, allMastery ?? [], lang),
    [allMastery, lang, mathModule],
  );
  const reportTree = useMemo(
    () => deriveReportTree(readMasterySignals(childId), allCompetencies, currentGrade, lang),
    [childId, currentGrade, lang, allMastery, mathModule, readMasterySignals],
  );
  // One web per tracked subject (046 US2). Mathematics is the only tracked subject today; each
  // entry brings its own heading, so a further subject module just adds an entry here.
  const subjectWebs = [
    { subjectId: "math", web: <MathematicsRadar progress={mathematicsAreaProgress} /> },
  ];
  const hasAnyProgress = skillTableRows.length > 0;
  const hasMentalAdditionProgress =
    mastery !== null && mastery.grades.some((grade) => grade.percentage !== "not-started");

  return (
    <div className="card">
      <h2>{t("advancementReport.heading")}</h2>
      {mastery !== null && hasMentalAdditionProgress && (
        <p>{t("advancementReport.masteryPercent", { percent: Math.round(mastery.percentage) })}</p>
      )}
      <BirthYearInput currentGrade={currentGrade} birthYear={birthYear} onSave={setBirthYear} />
      {hydrated && !hasAnyProgress && <p>{t("advancementReport.noProgressYet")}</p>}
      {subjectWebs.map(({ subjectId, web }) => (
        <section key={subjectId} className="subject-web" data-subject={subjectId}>
          {web}
        </section>
      ))}
      <WholeChildRadar mathematicsAreaProgress={mathematicsAreaProgress} />
      <ProgressReport mathematicsAreaProgress={mathematicsAreaProgress} grade={currentGrade} tree={reportTree} />
      {skillTableRows.length > 0 && <SkillMasteryTable rows={skillTableRows} />}
    </div>
  );
}
