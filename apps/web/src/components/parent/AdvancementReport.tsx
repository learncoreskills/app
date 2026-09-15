import { useMemo } from "react";

import { allCompetencies, mentalAdditionCompetency } from "../../curriculum.js";
import { useChildGrade } from "../../hooks/useChildGrade.js";
import { useMastery } from "../../hooks/useMastery.js";
import { computeMathematicsAreaProgress } from "../../radar/mathematicsRadar.js";
import { deriveSkillTableRows } from "../../report/skillTable.js";
import { readMasterySignals } from "../../storage/masterySignals.js";
import { GradeSelector } from "./GradeSelector.js";
import { MathematicsRadar } from "./MathematicsRadar.js";
import { SkillMasteryTable } from "./SkillMasteryTable.js";
import { WholeChildRadar } from "./WholeChildRadar.js";

export interface AdvancementReportProps {
  childId: string;
}

/**
 * Parent-facing per-competency mastery view (FR-002) — reuses the same mastery computation
 * MasteryDisplay already shows on the child-facing screen, no new mastery logic. Shows a
 * "no progress yet" state (FR-003) when nothing has been attempted, instead of a bare 0% — this
 * takes precedence over the grade prompt below (contracts/screen-flow.md): there is nothing for
 * either radar chart to plot yet regardless of grade.
 *
 * `useMastery` returns one entry per known competency (012-progression-radar-chart); this
 * component's own text still reports only mental addition, unchanged from before that
 * generalization — the radar charts (added alongside this text, not replacing it) are what
 * consume the rest of the array.
 */
export function AdvancementReport({ childId }: AdvancementReportProps) {
  const allMastery = useMastery(childId);
  const mastery = allMastery?.find((m) => m.competencyId === mentalAdditionCompetency.id) ?? null;
  const { currentGrade, setGrade } = useChildGrade(childId);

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
    () => deriveSkillTableRows(allCompetencies, allMastery ?? []),
    [allMastery],
  );
  const hasAnyProgress = skillTableRows.length > 0 || (mastery !== null && mastery.grades.some((grade) => grade.percentage !== "not-started"));

  if (!hasAnyProgress) {
    return (
      <div className="card">
        <h2>Advancement Report</h2>
        <p>No progress yet — mastery will show up here once practice sessions are completed.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>Advancement Report</h2>
      {mastery !== null && mastery.grades.some((grade) => grade.percentage !== "not-started") && (
        <p>
          Mental addition mastery: <strong>{Math.round(mastery.percentage)}%</strong>
        </p>
      )}
      <GradeSelector currentGrade={currentGrade} onSelect={setGrade} />
      {mathematicsAreaProgress !== null && (
        <>
          <MathematicsRadar progress={mathematicsAreaProgress} />
          <WholeChildRadar mathematicsAreaProgress={mathematicsAreaProgress} />
        </>
      )}
      {skillTableRows.length > 0 && <SkillMasteryTable rows={skillTableRows} />}
    </div>
  );
}
