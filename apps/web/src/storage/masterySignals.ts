import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { creditSignalsThroughAliasMap, loadedAliasMap, type AliasMap } from "../domain/curriculum/aliasMap.js";
import { getSignals } from "./progressCache.js";

// The cache replaces (never mutates) a child's array, so identity is a safe memo key.
const memo = new WeakMap<MasterySignal[], { map: AliasMap; credited: MasterySignal[] }>();

/**
 * Returns the child's mastery signals from the hydrated IndexedDB snapshot ([] if none/not yet loaded),
 * with old competency ids also credited to the skills they map to (057 alias map). Resolution happens
 * here, at read time only: stored rows and the snapshot itself are never rewritten.
 */
export function readMasterySignals(childId: string): MasterySignal[] {
  const stored = getSignals(childId);
  const map = loadedAliasMap();
  if (Object.keys(map).length === 0) return stored;
  const cached = memo.get(stored);
  if (cached !== undefined && cached.map === map) return cached.credited;
  const credited = creditSignalsThroughAliasMap(stored, map);
  memo.set(stored, { map, credited });
  return credited;
}
