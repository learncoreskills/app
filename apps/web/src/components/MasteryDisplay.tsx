import type { CompetencyMastery } from "@learncoreskills/mastery-engine";

export interface MasteryDisplayProps {
  mastery: CompetencyMastery | null;
}

export function MasteryDisplay({ mastery }: MasteryDisplayProps) {
  const percentage = mastery?.percentage ?? 0;

  return (
    <p>
      Mental addition mastery: <strong>{Math.round(percentage)}%</strong>
    </p>
  );
}
