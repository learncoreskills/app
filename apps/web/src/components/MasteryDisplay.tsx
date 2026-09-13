import type { CompetencyMastery } from "@learncoreskills/mastery-engine";

export interface MasteryDisplayProps {
  mastery: CompetencyMastery | null;
}

export function MasteryDisplay({ mastery }: MasteryDisplayProps) {
  const percentage = mastery?.percentage ?? 0;
  const rounded = Math.round(percentage);

  return (
    <div className="card">
      <p className="mastery-text">
        <span aria-hidden="true">⭐</span> Mental addition mastery: <strong>{rounded}%</strong>
      </p>
      <span className="progress-track" aria-hidden="true">
        <span className="progress-fill" style={{ width: `${rounded}%` }} />
      </span>
    </div>
  );
}
