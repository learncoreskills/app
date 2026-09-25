import { ANSWERED_QUESTIONS_STORE, CHILD_SUBJECT_INDEX, openDatabase } from "./database.js";
import type { AnsweredQuestionEntry } from "./types.js";

const MAX_ENTRIES_PER_SUBJECT = 50;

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

/**
 * Puts `entry` into `answeredQuestions` and deletes the oldest entry for
 * `(entry.childId, entry.subjectId)` if the count now exceeds 50 (data-model.md "Retention rule",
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

  if (existing.length > MAX_ENTRIES_PER_SUBJECT) {
    const sorted = [...existing].sort(byOldestFirst);
    const toDelete = sorted.slice(0, existing.length - MAX_ENTRIES_PER_SUBJECT);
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

/** Up to 50 entries for `(childId, subjectId)`, newest first (contracts/progress-store.md). */
export async function getRecentAnswers(
  childId: string,
  subjectId: string,
): Promise<AnsweredQuestionEntry[]> {
  const db = await openDatabase();
  const tx = db.transaction(ANSWERED_QUESTIONS_STORE, "readonly");
  const index = tx.objectStore(ANSWERED_QUESTIONS_STORE).index(CHILD_SUBJECT_INDEX);
  const entries = await requestToPromise(index.getAll(IDBKeyRange.only([childId, subjectId])));
  return entries.sort((a, b) => b.timestamp - a.timestamp).slice(0, MAX_ENTRIES_PER_SUBJECT);
}
