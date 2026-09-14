import { useMastery } from "../../hooks/useMastery.js";

export interface AdvancementReportProps {
  childId: string;
}

/**
 * Parent-facing per-competency mastery view (FR-002) — reuses the same mastery computation
 * MasteryDisplay already shows on the child-facing screen, no new mastery logic. Shows a
 * "no progress yet" state (FR-003) when nothing has been attempted, instead of a bare 0%.
 */
export function AdvancementReport({ childId }: AdvancementReportProps) {
  const mastery = useMastery(childId);

  if (mastery === null || mastery.tiers.every((tier) => tier.percentage === "not-started")) {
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
      <p>
        Mental addition mastery: <strong>{Math.round(mastery.percentage)}%</strong>
      </p>
    </div>
  );
}
