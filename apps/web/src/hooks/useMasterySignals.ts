import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { useCallback, useSyncExternalStore } from "react";

import { readMasterySignals } from "../storage/masterySignals.js";
import { getVersion, isHydrated, subscribe } from "../storage/progressCache.js";

/**
 * Read-only access to the child's mastery signals (the one boundary components use instead of
 * importing storage/* directly, 026-web-domain-separation). Subscribes to the progress cache, so the
 * component re-renders — and the returned function changes identity — whenever the snapshot changes
 * (hydration, a recorded answer, import, delete).
 */
export function useMasterySignals(): (childId: string) => MasterySignal[] {
  const cacheVersion = useSyncExternalStore(subscribe, getVersion);
  // cacheVersion is a deliberate dependency: a new function identity invalidates callers' memos.
  return useCallback((childId: string) => readMasterySignals(childId), [cacheVersion]);
}

/** True once the child's history has been loaded from IndexedDB (so "no results" is trustworthy). */
export function useProgressHydrated(childId: string | null): boolean {
  useSyncExternalStore(subscribe, getVersion);
  return childId !== null && isHydrated(childId);
}
