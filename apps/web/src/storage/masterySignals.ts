import { childStorageKey } from "@learncoreskills/profiles";
import type { MasterySignal } from "@learncoreskills/plugin-engine";

const SIGNALS_KEY = "mastery-signals";

/**
 * Migrates one parsed, untrusted signal record from the pre-rename shape (`tier`) to the current
 * shape (`grade`) — idempotent: a record that already has `grade` (or lacks `tier` entirely)
 * passes through unchanged (data-model.md §2a, spec.md FR-011/FR-012).
 */
function migrateStoredSignal(raw: unknown): MasterySignal {
  const record = raw as Record<string, unknown>;
  if (typeof record.tier === "number" && typeof record.grade !== "number") {
    const { tier, ...rest } = record;
    return { ...rest, grade: tier } as MasterySignal;
  }
  return raw as MasterySignal;
}

/** Returns the persisted signal log for one child, [] if none recorded yet. */
export function readMasterySignals(childId: string): MasterySignal[] {
  const raw = window.localStorage.getItem(childStorageKey(childId, SIGNALS_KEY));
  if (!raw) return [];
  const parsed = JSON.parse(raw) as unknown[];
  return parsed.map(migrateStoredSignal);
}

/** Appends one signal to the child's persisted log immediately (not batched). */
export function appendMasterySignal(childId: string, signal: MasterySignal): void {
  const signals = [...readMasterySignals(childId), signal];
  window.localStorage.setItem(childStorageKey(childId, SIGNALS_KEY), JSON.stringify(signals));
}

/**
 * Replaces the child's entire persisted signal log with `signals` — unlike `appendMasterySignal`,
 * which only adds one. Used by child import (011-parent-area-export-import) to restore a full
 * exported history in one write.
 */
export function writeMasterySignals(childId: string, signals: MasterySignal[]): void {
  window.localStorage.setItem(childStorageKey(childId, SIGNALS_KEY), JSON.stringify(signals));
}
