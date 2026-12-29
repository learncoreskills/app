/**
 * Opt-in practice signals (spec 093 US9), per child in localStorage. Off by default: while a parent has
 * not turned it on there is no record at all and every write is a no-op. Turning it off deletes it.
 * Nothing here is ever sent anywhere; it leaves the device only in a file the parent exports.
 */
import type { SignalItem } from "@learncoreskills/child-export";

export const SIGNALS_KEY_PREFIX = "lcs.signals.";
export const MAX_SIGNAL_ITEMS = 200;

export type StoredSignalItem = SignalItem & { at: number };

export interface PracticeSignals {
  version: 1;
  /** Random id that lets two exports of the same child be recognised; unrelated to the profile. */
  pseudonym: string;
  confusing: StoredSignalItem[];
  abandoned: StoredSignalItem[];
}

export function signalsKey(childId: string): string {
  return `${SIGNALS_KEY_PREFIX}${childId}`;
}

/** The child's signals, or null when the parent has not turned them on (or the record is unreadable). */
export function loadSignals(childId: string): PracticeSignals | null {
  try {
    const text = window.localStorage.getItem(signalsKey(childId));
    if (text === null) return null;
    const raw = JSON.parse(text) as Partial<PracticeSignals> | null;
    if (raw?.version !== 1 || typeof raw.pseudonym !== "string") return null;
    if (!Array.isArray(raw.confusing) || !Array.isArray(raw.abandoned)) return null;
    return raw as PracticeSignals;
  } catch {
    return null;
  }
}

function save(childId: string, signals: PracticeSignals): boolean {
  try {
    window.localStorage.setItem(signalsKey(childId), JSON.stringify(signals));
    return true;
  } catch {
    return false;
  }
}

export function enableSignals(childId: string): boolean {
  if (loadSignals(childId) !== null) return true;
  return save(childId, { version: 1, pseudonym: crypto.randomUUID(), confusing: [], abandoned: [] });
}

/** Turns the signals off and deletes everything recorded (also used when a child is deleted). */
export function disableSignals(childId: string): void {
  try {
    window.localStorage.removeItem(signalsKey(childId));
  } catch {
    // Storage unavailable: nothing could have been written either.
  }
}

function add(childId: string, list: "confusing" | "abandoned", item: SignalItem): void {
  const signals = loadSignals(childId);
  if (signals === null || signals[list].some((i) => i.itemId === item.itemId)) return;
  const next = [...signals[list], { ...item, at: Date.now() }].slice(-MAX_SIGNAL_ITEMS);
  save(childId, { ...signals, [list]: next });
}

export function markConfusing(childId: string, item: SignalItem): void {
  add(childId, "confusing", item);
}

export function recordAbandoned(childId: string, item: SignalItem): void {
  add(childId, "abandoned", item);
}
