import type { Competency } from "@learncoreskills/competency-model";

import { allCompetencies } from "../curriculum.js";
import { skillLabelFor } from "../report/skillTable.js";
import { buildSyllabusGrade } from "../syllabus.js";
import { readMasterySignals } from "../storage/masterySignals.js";
import { skillsFrameworkTierLabels } from "../skillsFrameworkSkills.js";

const GRADE_TIER: Record<"P" | 1 | 2 | 3 | 4 | 5, keyof typeof skillsFrameworkTierLabels> = {
  P: "P",
  1: "G1",
  2: "G2",
  3: "G3",
  4: "G4",
  5: "G5",
};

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
  const gradeLabel = skillsFrameworkTierLabels[GRADE_TIER[grade]];
  const passedCount = entries.filter((e) => e.passStatus === "passed").length;

  return (
    <div className="card syllabus-view">
      <div className="syllabus-view-header">
        <button
          type="button"
          className="btn-ghost syllabus-nav-btn"
          onClick={onPrevGrade}
          disabled={!hasPrevGrade}
        >
          <span aria-hidden="true">◀</span> Previous grade
        </button>
        <div className="syllabus-view-title">
          <h2 className="card-title">{gradeLabel}</h2>
          {entries.length > 0 && (
            <span className="syllabus-view-subtitle">
              {passedCount} of {entries.length} passed
            </span>
          )}
        </div>
        <button
          type="button"
          className="btn-ghost syllabus-nav-btn"
          onClick={onNextGrade}
          disabled={!hasNextGrade}
        >
          Next grade <span aria-hidden="true">▶</span>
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
                <span
                  className={`syllabus-entry-status-icon syllabus-entry-status-icon-${passStatus}`}
                  aria-hidden="true"
                >
                  {passStatus === "passed" ? "✓" : "○"}
                </span>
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
