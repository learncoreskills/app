import { ANSWERED_QUESTIONS_STORE, CHILD_SUBJECT_INDEX, openDatabase } from "./database.js";
import type { AnsweredQuestionEntry } from "./types.js";

export const MAX_ENTRIES_PER_BUCKET = 50;

/** Retention bucket: (childId, competencyId, grade, activityKey ?? "default"). */
export function bucketKey(entry: AnsweredQuestionEntry): string {
  return JSON.stringify([entry.childId, entry.competencyId, entry.grade, entry.activityKey ?? "default"]);
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Oldest first: by `timestamp`, tie-broken by `id` (data-model.md "Retention rule"). */
export function byOldestFirst(a: AnsweredQuestionEntry, b: AnsweredQuestionEntry): number {
  if (a.timestamp !== b.timestamp) return a.timestamp - b.timestamp;
  return a.id < b.id ? -1 : 1;
}

/** Keeps the 50 most recent rows of every bucket; returns kept rows (oldest first). */
export function applyRetention(entries: AnsweredQuestionEntry[]): AnsweredQuestionEntry[] {
  const buckets = new Map<string, AnsweredQuestionEntry[]>();
  for (const entry of entries) {
    const key = bucketKey(entry);
    const list = buckets.get(key);
    if (list) list.push(entry);
    else buckets.set(key, [entry]);
  }
  const kept: AnsweredQuestionEntry[] = [];
  for (const list of buckets.values()) {
    kept.push(...[...list].sort(byOldestFirst).slice(-MAX_ENTRIES_PER_BUCKET));
  }
  return kept.sort(byOldestFirst);
}

/**
 * Puts `entry` into `answeredQuestions` and deletes the oldest entry for
 * `(entry.childId, entry.subjectId)` if its (child, competency, grade, activity) bucket now exceeds 50 (data-model.md "Retention rule",
 * FR-002). Oldest is determined by `timestamp`, tie-broken by `id` (data-model.md). Operates
 * within `tx`, an already-open transaction covering `answeredQuestions` — the caller controls
 * commit/rollback, so this can share a transaction with a `monthlyScores` write
 * (contracts/progress-store.md "Both effects happen atomically").
 */
export async function putAnsweredQuestion(
  tx: IDBTransaction,
  entry: AnsweredQuestionEntry,
): Promise<void> {
  const store = tx.objectStore(ANSWERED_QUESTIONS_STORE);

  store.put(entry);

  const index = store.index(CHILD_SUBJECT_INDEX);
  const existing = await requestToPromise(
    index.getAll(IDBKeyRange.only([entry.childId, entry.subjectId])),
  );

  const key = bucketKey(entry);
  const bucket = existing.filter((e) => bucketKey(e) === key);
  if (bucket.length > MAX_ENTRIES_PER_BUCKET) {
    const sorted = [...bucket].sort(byOldestFirst);
    const toDelete = sorted.slice(0, bucket.length - MAX_ENTRIES_PER_BUCKET);
    for (const stale of toDelete) {
      store.delete(stale.id);
    }
  }
}

/**
 * Inserts `entry` into `answeredQuestions` in its own transaction, trimming to the 50 most recent
 * for `(entry.childId, entry.subjectId)` (data-model.md "Retention rule", FR-002).
 */
export async function insertAnsweredQuestion(entry: AnsweredQuestionEntry): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(ANSWERED_QUESTIONS_STORE, "readwrite");
  await putAnsweredQuestion(tx, entry);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** All retained entries for `(childId, subjectId)`, newest first (contracts/progress-store.md). */
export async function getRecentAnswers(
  childId: string,
  subjectId: string,
): Promise<AnsweredQuestionEntry[]> {
  const db = await openDatabase();
  const tx = db.transaction(ANSWERED_QUESTIONS_STORE, "readonly");
  const index = tx.objectStore(ANSWERED_QUESTIONS_STORE).index(CHILD_SUBJECT_INDEX);
  const entries = await requestToPromise(index.getAll(IDBKeyRange.only([childId, subjectId])));
  return entries.sort((a, b) => b.timestamp - a.timestamp);
}

/** Every retained answer of `childId` across all subjects, oldest first. */
export async function getChildAnswers(childId: string): Promise<AnsweredQuestionEntry[]> {
  const db = await openDatabase();
  const tx = db.transaction(ANSWERED_QUESTIONS_STORE, "readonly");
  const index = tx.objectStore(ANSWERED_QUESTIONS_STORE).index(CHILD_SUBJECT_INDEX);
  const entries = await requestToPromise(
    index.getAll(IDBKeyRange.bound([childId, ""], [childId, "￿"])),
  );
  return entries.sort(byOldestFirst);
}
