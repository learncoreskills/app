import { useState } from "react";

import { exercises, type Grade } from "../exercises.js";
import type { PracticeSessionSelection } from "../mixedSession.js";

export interface GradePickerProps {
  onStart: (selections: PracticeSessionSelection[]) => void;
}

/**
 * One checkbox per operation, plus (only while checked) a "Grade" selector for that operation —
 * replaces the old single Operation+Tier dropdown pair. A child can check one or more operations;
 * each checked operation keeps its own independent grade (data-model.md §4). "Start session" is
 * disabled until at least one operation is checked (spec.md FR-002).
 */
export function GradePicker({ onStart }: GradePickerProps) {
  const [gradeByExerciseKey, setGradeByExerciseKey] = useState<Record<string, Grade>>({});

  const checkedKeys = exercises.map((e) => e.key).filter((key) => key in gradeByExerciseKey);

  function toggleExercise(key: string, checked: boolean): void {
    setGradeByExerciseKey((current) => {
      const next = { ...current };
      if (checked) {
        const exercise = exercises.find((e) => e.key === key);
        next[key] = exercise?.competency.targetGrade === "P" ? "P" : 1;
      } else {
        delete next[key];
      }
      return next;
    });
  }

  function setGrade(key: string, grade: Grade): void {
    setGradeByExerciseKey((current) => ({ ...current, [key]: grade }));
  }

  function handleStart(): void {
    const selections: PracticeSessionSelection[] = exercises
      .filter((e) => e.key in gradeByExerciseKey)
      .map((e) => ({ exerciseKey: e.key, grade: gradeByExerciseKey[e.key]! }));
    onStart(selections);
  }

  return (
    <div className="card">
      <h2 className="card-title">
        <span aria-hidden="true">🧮 </span>Practice session
      </h2>
      {exercises.map((exercise) => {
        const checked = exercise.key in gradeByExerciseKey;
        const grades: Grade[] =
          exercise.competency.targetGrade === "P"
            ? ["P"]
            : Array.from(
                { length: exercise.competency.gradeCount },
                (_, i) => (i + 1) as Grade,
              );
        const checkboxId = `exercise-checkbox-${exercise.key}`;
        const gradeSelectId = `grade-select-${exercise.key}`;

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
            {checked && (
              <>
                <label htmlFor={gradeSelectId} className="field-label">
                  Grade
                </label>
                <select
                  id={gradeSelectId}
                  className="select-input"
                  value={gradeByExerciseKey[exercise.key]}
                  onChange={(e) => {
                    const val = e.target.value;
                    setGrade(exercise.key, (val === "P" ? "P" : Number(val)) as Grade);
                  }}
                >
                  {grades.map((g) => (
                    <option key={g} value={g}>
                      {g === "P" ? "P" : `Grade ${g}`}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        );
      })}
      <button
        type="button"
        className="btn btn-teal btn-lg"
        disabled={checkedKeys.length === 0}
        onClick={handleStart}
      >
        <span aria-hidden="true">🚀 </span>Start session
      </button>
    </div>
  );
}
