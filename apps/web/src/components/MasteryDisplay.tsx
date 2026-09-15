import type { CompetencyMastery } from "@learncoreskills/mastery-engine";

export interface MasteryDisplayProps {
  mastery: CompetencyMastery | null;
  /** Which exercise this mastery percentage is for — defaults to the app's original label. */
  label?: string;
}

export function MasteryDisplay({ mastery, label = "Mental addition" }: MasteryDisplayProps) {
  const percentage = mastery?.percentage ?? 0;
  const rounded = Math.round(percentage);

  return (
    <div className="card">
      <p className="mastery-text">
        <span aria-hidden="true">⭐</span> {label} mastery: <strong>{rounded}%</strong>
      </p>
      <span className="progress-track" aria-hidden="true">
        <span className="progress-fill" style={{ width: `${rounded}%` }} />
      </span>
    </div>
  );
}
