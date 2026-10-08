import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { getSignals } from "./progressCache.js";

/** Returns the child's mastery signals from the hydrated IndexedDB snapshot ([] if none/not yet loaded). */
export function readMasterySignals(childId: string): MasterySignal[] {
  return getSignals(childId);
}
