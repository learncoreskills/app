import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { readMasterySignals } from "../storage/masterySignals.js";

/**
 * Thin read-only wrapper around storage/masterySignals.ts's readMasterySignals — the one caller
 * boundary FR-003 permits outside the domain layer, for components that need the raw signal log
 * rather than `useMastery`'s already-computed-per-competency shape (026-web-domain-separation
 * User Story 4: no component under apps/web/src/components/ imports storage/* directly).
 *
 * Returns a plain function (not memoized state) — matches the synchronous, read-at-call-time
 * behavior every current caller already relies on (GradePicker reads at "Start session" click
 * time; TopicMasteryTags/SubjectPracticePage/AdvancementReport read once per render).
 */
export function useMasterySignals(): (childId: string) => MasterySignal[] {
  return readMasterySignals;
}
