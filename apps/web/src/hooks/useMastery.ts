import { computeCompetencyMastery, type CompetencyMastery } from "@learncoreskills/mastery-engine";
import { useMemo } from "react";

import { mentalAdditionCompetency } from "../curriculum.js";
import { readMasterySignals } from "../storage/masterySignals.js";

/**
 * Recomputes mastery for the given child from their persisted signal log. Pass a changing
 * `refreshToken` (e.g. a counter bumped after each appendMasterySignal call) to force a
 * recompute after new signals are written.
 */
export function useMastery(
  childId: string | null,
  refreshToken: number = 0,
): CompetencyMastery | null {
  return useMemo(() => {
    if (childId === null) return null;
    return computeCompetencyMastery(readMasterySignals(childId), mentalAdditionCompetency);
    // refreshToken has no effect on the computation itself — it's a deliberate extra dependency
    // so callers can force a recompute (e.g. after appendMasterySignal) by bumping it.
  }, [childId, refreshToken]);
}
