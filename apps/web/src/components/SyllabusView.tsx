import type { Competency } from "@learncoreskills/competency-model";

import { allCompetencies } from "../curriculum.js";
import { skillLabelFor } from "../report/skillTable.js";
import { buildSyllabusGrade } from "../syllabus.js";
import { readMasterySignals } from "../storage/masterySignals.js";

export interface SyllabusViewProps {
  childId: string;
  grade: "P" | 1 | 2 | 3 | 4 | 5;
  onSelectCompetency: (competency: Competency, grade: "P" | 1 | 2 | 3 | 4 | 5) => void;
  onPrevGrade: () => void;
  onNextGrade: () => void;
  hasPrevGrade: boolean;
  hasNextGrade: boolean;
}

/**
 * Lists every Mathematics competency targeted at `grade` with a live Passed/Not-yet status
 * (024-syllabus-competency-score FR-001/FR-003/FR-010). Clicking a row opens the existing
 * practice/session flow for that competency at the grade currently displayed (FR-008).
 * Previous/next grade controls are disabled (not hidden) at the lowest/highest defined grade
 * (FR-002), keeping the layout consistent.
 */
export function SyllabusView({
  childId,
  grade,
  onSelectCompetency,
  onPrevGrade,
  onNextGrade,
  hasPrevGrade,
  hasNextGrade,
}: SyllabusViewProps) {
  const signals = readMasterySignals(childId);
  const { entries } = buildSyllabusGrade(signals, allCompetencies, grade);

  return (
    <div className="card syllabus-view">
      <div className="syllabus-view-header">
        <button type="button" onClick={onPrevGrade} disabled={!hasPrevGrade}>
          <span aria-hidden="true">◀ </span>Previous grade
        </button>
        <h2 className="card-title">
          <span aria-hidden="true">📖 </span>Syllabus
        </h2>
        <button type="button" onClick={onNextGrade} disabled={!hasNextGrade}>
          Next grade<span aria-hidden="true"> ▶</span>
        </button>
      </div>
      {entries.length === 0 ? (
        <p className="syllabus-empty-state">No competencies defined for this grade yet.</p>
      ) : (
        <ul className="syllabus-entry-list">
          {entries.map(({ competency, passStatus }) => (
            <li key={competency.id}>
              <button
                type="button"
                className="syllabus-entry"
                onClick={() => onSelectCompetency(competency, grade)}
              >
                <span className="syllabus-entry-label">{skillLabelFor(competency.id)}</span>
                <span
                  className={`syllabus-entry-status syllabus-entry-status-${passStatus}`}
                >
                  {passStatus === "passed" ? "Passed" : "Not yet"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
