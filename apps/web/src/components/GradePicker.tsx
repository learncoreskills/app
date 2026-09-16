import { deriveTopicGrade } from "@learncoreskills/mastery-engine";
import { useState } from "react";

import { useChildGrade } from "../hooks/useChildGrade.js";
import { useMasterySignals } from "../hooks/useMasterySignals.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { exercises, type Grade } from "../domain/session/exerciseRegistry.js";
import type { PracticeSessionSelection } from "../domain/session/mixedSession.js";

export interface GradePickerProps {
  childId: string;
  onStart: (selections: PracticeSessionSelection[]) => void;
}

/**
 * One checkbox per topic — no grade/level control (019-per-topic-grade-progression FR-009). Each
 * checked topic's grade is resolved automatically at "Start session" time via deriveTopicGrade,
 * from the child's own signal history and school grade, never chosen manually (spec.md FR-006/
 * FR-007 — resolved once here, then fixed for the whole session).
 *
 * The full topic list is collapsed behind a `<details>` disclosure by default — listing every
 * topic up front added little once the list grew past four operations plus six baseline modules;
 * a parent/child now opens it deliberately instead of scrolling past all of them every time.
 */
export function GradePicker({ childId, onStart }: GradePickerProps) {
  const [checkedKeys, setCheckedKeys] = useState<Set<string>>(new Set());
  const { currentGrade: schoolGrade } = useChildGrade(childId);
  const readMasterySignals = useMasterySignals();
  const { t } = useTranslation();

  function toggleExercise(key: string, checked: boolean): void {
    setCheckedKeys((current) => {
      const next = new Set(current);
      if (checked) {
        next.add(key);
      } else {
        next.delete(key);
      }
      return next;
    });
  }

  function handleStart(): void {
    const signals = readMasterySignals(childId);
    // "P" or not-yet-set both floor to 1 (spec.md FR-005 edge cases) — deriveTopicGrade never sees
    // the "P" literal itself (contracts/derive-topic-grade.api.md).
    const schoolGradeFloor = schoolGrade === "P" || schoolGrade === null ? 1 : schoolGrade;

    const selections: PracticeSessionSelection[] = exercises
      .filter((exercise) => checkedKeys.has(exercise.key))
      .map((exercise) => {
        const grade: Grade =
          exercise.competency.gradeCount <= 1
            ? "P"
            : (deriveTopicGrade(signals, exercise.competency, schoolGradeFloor) as Grade);
        return { exerciseKey: exercise.key, grade };
      });
    onStart(selections);
  }

  return (
    <div className="card">
      <h2 className="card-title">
        <span aria-hidden="true">🧮 </span>
        {t("gradePicker.heading")}
      </h2>
      <details className="activity-picker">
        <summary className="activity-picker-summary">
          {checkedKeys.size === 0
            ? t("gradePicker.chooseActivities")
            : t("gradePicker.activitiesSelected", { count: checkedKeys.size })}
        </summary>
        <div className="activity-picker-body">
          {exercises.map((exercise) => {
            const checked = checkedKeys.has(exercise.key);
            const checkboxId = `exercise-checkbox-${exercise.key}`;

            return (
              <div className="field" key={exercise.key}>
                <label htmlFor={checkboxId} className="field-label">
                  <input
                    id={checkboxId}
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => toggleExercise(exercise.key, e.target.checked)}
                  />
                  <span aria-hidden="true">{exercise.icon} </span>
                  {exercise.label}
                </label>
              </div>
            );
          })}
        </div>
      </details>
      <button
        type="button"
        className="btn btn-teal btn-lg"
        disabled={checkedKeys.size === 0}
        onClick={handleStart}
      >
        <span aria-hidden="true">🚀 </span>
        {t("gradePicker.startSession")}
      </button>
    </div>
  );
}
