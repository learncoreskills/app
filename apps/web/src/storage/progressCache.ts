import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { getChildAnswers, type AnsweredQuestionEntry } from "@learncoreskills/progress-store";

/** Converts one stored answer into the mastery signal the engine reads (timeMs defaults to 0). */
export function entryToSignal(entry: AnsweredQuestionEntry): MasterySignal {
  return {
    competencyId: entry.competencyId,
    grade: entry.grade,
    correct: entry.correct,
    timeMs: entry.timeTakenMs ?? 0,
    timestamp: entry.timestamp,
    questionId: entry.questionId,
    correctAnswer: entry.correctAnswer,
    submittedAnswer: entry.submittedAnswer,
    ...(entry.activityKey !== undefined ? { activityKey: entry.activityKey } : {}),
    ...(entry.attempts !== undefined ? { attempts: entry.attempts } : {}),
    ...(entry.help !== undefined ? { help: entry.help } : {}),
    ...(entry.misconception !== undefined ? { misconception: entry.misconception } : {}),
  };
}

/** Most recent answers kept per (competency, grade, activity) — mirrors progress-store's retention. */
const MAX_PER_BUCKET = 50;

const signalsByChild = new Map<string, MasterySignal[]>();
const hydratedChildren = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;
const EMPTY: MasterySignal[] = [];

function notify(): void {
  version += 1;
  for (const listener of [...listeners]) listener();
}

function bucketOf(signal: MasterySignal): string {
  return `${signal.competencyId}|${signal.grade}|${signal.activityKey ?? "default"}`;
}

/** Loads the child's retained answers from IndexedDB (the single store) into the in-memory snapshot
 *  the synchronous readers use. A storage failure leaves an empty (but hydrated) snapshot. */
export async function hydrateProgress(childId: string): Promise<void> {
  let signals: MasterySignal[] = [];
  try {
    signals = (await getChildAnswers(childId)).map(entryToSignal);
  } catch {
    // Storage unavailable: StorageUnavailableNotice tells the user; readers just see no history.
  }
  signalsByChild.set(childId, signals);
  hydratedChildren.add(childId);
  notify();
}

/** The child's snapshot ([] until hydrated or when there is no history). Stable between changes. */
export function getSignals(childId: string): MasterySignal[] {
  return signalsByChild.get(childId) ?? EMPTY;
}

export function isHydrated(childId: string): boolean {
  return hydratedChildren.has(childId);
}

/** Appends one just-recorded signal to the snapshot, applying the same per-bucket retention. */
export function addSignal(childId: string, signal: MasterySignal): void {
  const next = [...getSignals(childId), signal];
  const key = bucketOf(signal);
  const inBucket = next.filter((s) => bucketOf(s) === key);
  if (inBucket.length > MAX_PER_BUCKET) {
    const drop = inBucket.slice(0, inBucket.length - MAX_PER_BUCKET);
    signalsByChild.set(childId, next.filter((s) => !drop.includes(s)));
  } else {
    signalsByChild.set(childId, next);
  }
  hydratedChildren.add(childId);
  notify();
}

/** Forgets the child's snapshot (profile deleted, or before a re-hydrate). */
export function clear(childId: string): void {
  signalsByChild.delete(childId);
  hydratedChildren.delete(childId);
  notify();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Changes whenever any snapshot changes — the `useSyncExternalStore` snapshot value. */
export function getVersion(): number {
  return version;
}
