import { computeCompetencyMastery, type CompetencyMastery } from "@learncoreskills/mastery-engine";
import { useMemo, useSyncExternalStore } from "react";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { readMasterySignals } from "../storage/masterySignals.js";
import { getVersion, subscribe } from "../storage/progressCache.js";

/**
 * Recomputes mastery for every known competency (`curriculum.ts`'s `allCompetencies`) for the
 * given child from their persisted signal log. Pass a changing `refreshToken` (e.g. a counter
 * bumped after each recorded answer) to force a recompute after new signals are written.
 * Generalized from a single hardcoded competency to the full list in 012-progression-radar-chart
 * so the radar charts (which need every mathematics competency, not just mental addition) and
 * `AdvancementReport`'s existing display can share one read of the signal log.
 */
export function useMastery(
  childId: string | null,
  refreshToken: number = 0,
): CompetencyMastery[] | null {
  const cacheVersion = useSyncExternalStore(subscribe, getVersion);
  return useMemo(() => {
    if (childId === null) return null;
    const signals = readMasterySignals(childId);
    return allCompetencies.map((competency) => computeCompetencyMastery(signals, competency));
    // refreshToken has no effect on the computation itself — it's a deliberate extra dependency
    // so callers can force a recompute (e.g. after a recorded answer) by bumping it.
  }, [childId, refreshToken, cacheVersion]);
}
