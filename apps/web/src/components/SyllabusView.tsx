import type { Competency } from "@learncoreskills/competency-model";

import { allCompetencies } from "../curriculum.js";
import { exercises, type ExerciseDefinition } from "../exercises.js";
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
  onSelectActivity: (exercise: ExerciseDefinition, grade: "P" | 1 | 2 | 3 | 4 | 5) => void;
  onPrevGrade: () => void;
  onNextGrade: () => void;
  hasPrevGrade: boolean;
  hasNextGrade: boolean;
}

function activitiesFor(competency: Competency): ExerciseDefinition[] {
  return exercises.filter((exercise) =>
    exercise.competencies.some((c) => c.id === competency.id),
  );
}

function activityLabelFor(exercise: ExerciseDefinition, competency: Competency): string {
  return exercise.competencyLabels?.[competency.id] ?? exercise.label;
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

/**
 * Lists every Mathematics competency targeted at `grade` with a live Passed/Not-yet status
 * (024-syllabus-competency-score FR-001/FR-003/FR-010). Each row is a non-interactive summary
 * (competency + status, mirroring the parent-facing "what your child will learn" reference) with
 * a sub-line of clickable activity chips underneath — clicking a chip, or the Random chip when a
 * competency has more than one activity, opens the existing practice/session flow (FR-008). A
 * competency with no matching exercise yet shows "Coming soon" instead of any chip.
 * Previous/next grade controls are disabled (not hidden) at the lowest/highest defined grade
 * (FR-002), keeping the layout consistent.
 */
export function SyllabusView({
  childId,
  grade,
  onSelectActivity,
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
          {entries.map(({ competency, passStatus }) => {
            const activities = activitiesFor(competency);
            return (
              <li key={competency.id} className="syllabus-entry">
                <div className="syllabus-entry-summary">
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
                </div>
                <div className="syllabus-entry-activities">
                  {activities.length === 0 ? (
                    <span className="syllabus-entry-coming-soon">Coming soon</span>
                  ) : (
                    <>
                      {activities.map((exercise) => (
                        <button
                          key={exercise.key}
                          type="button"
                          className="syllabus-activity-chip"
                          onClick={() => onSelectActivity(exercise, grade)}
                        >
                          <span aria-hidden="true">{exercise.icon}</span>{" "}
                          {activityLabelFor(exercise, competency)}
                        </button>
                      ))}
                      {activities.length > 1 && (
                        <button
                          type="button"
                          className="syllabus-activity-chip syllabus-activity-random"
                          onClick={() => onSelectActivity(pickRandom(activities), grade)}
                        >
                          <span aria-hidden="true">🎲</span> Random
                        </button>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
