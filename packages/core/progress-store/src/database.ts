const DATABASE_NAME = "learncoreskills";
const DATABASE_VERSION = 1;

export const ANSWERED_QUESTIONS_STORE = "answeredQuestions";
export const MONTHLY_SCORES_STORE = "monthlyScores";
export const META_STORE = "meta";

/** Compound index name used by both `answeredQuestions` and `monthlyScores` for the
 *  "this child+subject" access pattern (data-model.md). */
export const CHILD_SUBJECT_INDEX = "childId+subjectId";
const TIMESTAMP_INDEX = "timestamp";

let openPromise: Promise<IDBDatabase> | undefined;

function upgrade(db: IDBDatabase): void {
  const answeredQuestions = db.createObjectStore(ANSWERED_QUESTIONS_STORE, { keyPath: "id" });
  answeredQuestions.createIndex(CHILD_SUBJECT_INDEX, ["childId", "subjectId"]);
  answeredQuestions.createIndex(TIMESTAMP_INDEX, "timestamp");

  const monthlyScores = db.createObjectStore(MONTHLY_SCORES_STORE, { keyPath: "id" });
  monthlyScores.createIndex(CHILD_SUBJECT_INDEX, ["childId", "subjectId"]);

  db.createObjectStore(META_STORE, { keyPath: "id" });
}

/**
 * Opens (or returns the already-open) shared `learncoreskills` IndexedDB database, creating its
 * object stores/indexes on first open via the native `onupgradeneeded` mechanism (research.md "One
 * IndexedDB database, versioned via the native `onupgradeneeded` mechanism"). Callers share one
 * cached open-database promise rather than re-opening per call.
 */
export function openDatabase(): Promise<IDBDatabase> {
  if (!openPromise) {
    openPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => upgrade(request.result);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    // A failed open (e.g. quota/private-mode) must not permanently poison every future call —
    // clear the cache so a later retry can succeed once the underlying condition clears (FR-015).
    openPromise.catch(() => {
      openPromise = undefined;
    });
  }
  return openPromise;
}
