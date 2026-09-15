import { useState } from "react";

import { exercises, type ExerciseDefinition, type Tier } from "../exercises.js";

export interface TierPickerProps {
  selectedExerciseKey: string;
  onSelectExercise: (key: string) => void;
  onStart: (exerciseKey: string, tier: Tier) => void;
}

export function TierPicker({ selectedExerciseKey, onSelectExercise, onStart }: TierPickerProps) {
  const [tier, setTier] = useState<Tier>(1);
  const selectedExercise: ExerciseDefinition =
    exercises.find((e) => e.key === selectedExerciseKey) ?? exercises[0]!;
  const tiers = Array.from({ length: selectedExercise.competency.tierCount }, (_, i) => (i + 1) as Tier);

  return (
    <div className="card">
      <h2 className="card-title">
        <span aria-hidden="true">{selectedExercise.icon}</span>Mental {selectedExercise.label.toLowerCase()}
      </h2>
      <div className="field">
        <label htmlFor="exercise-select" className="field-label">
          Operation
        </label>
        <select
          id="exercise-select"
          className="select-input"
          value={selectedExerciseKey}
          onChange={(e) => onSelectExercise(e.target.value)}
        >
          {exercises.map((exercise) => (
            <option key={exercise.key} value={exercise.key}>
              {exercise.label}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="tier-select" className="field-label">
          Tier
        </label>
        <select
          id="tier-select"
          className="select-input"
          value={tier}
          onChange={(e) => setTier(Number(e.target.value) as Tier)}
        >
          {tiers.map((t) => (
            <option key={t} value={t}>
              Tier {t}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        className="btn btn-teal btn-lg"
        onClick={() => onStart(selectedExerciseKey, tier)}
      >
        <span aria-hidden="true">🚀 </span>Start session
      </button>
    </div>
  );
}
