import { CHILD_SUBJECT_INDEX, MONTHLY_SCORES_STORE, openDatabase } from "./database.js";
import type { MonthlyScore } from "./types.js";

const MAX_ATTEMPTS_PER_MONTH = 50;

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Device-local `YYYY-MM` for a Unix epoch millisecond timestamp (spec Assumptions). */
export function yearMonthFor(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function rowId(childId: string, subjectId: string, yearMonth: string): string {
  return `${childId}:${subjectId}:${yearMonth}`;
}

/**
 * Gets-or-creates the `(childId, subjectId, yearMonth)` row for `timestamp` and, if its
 * `attemptsCount < 50`, increments `attemptsCount` (and `correctCount` if `correct`). Before
 * doing so, freezes any existing unfrozen row for `(childId, subjectId)` whose `yearMonth` differs
 * from the new one (lazy freeze, data-model.md "Freeze rule"). Operates within `tx`, an
 * already-open transaction covering `monthlyScores` — the caller controls commit/rollback, so this
 * can share a transaction with an `answeredQuestions` write (contracts/progress-store.md "Both
 * effects happen atomically").
 */
export async function putMonthlyScoreForAnswer(
  tx: IDBTransaction,
  childId: string,
  subjectId: string,
  timestamp: number,
  correct: boolean,
): Promise<void> {
  const store = tx.objectStore(MONTHLY_SCORES_STORE);
  const index = store.index(CHILD_SUBJECT_INDEX);

  const yearMonth = yearMonthFor(timestamp);
  const existingRows = await requestToPromise(
    index.getAll(IDBKeyRange.only([childId, subjectId])),
  );

  for (const row of existingRows as MonthlyScore[]) {
    if (!row.isFrozen && row.yearMonth !== yearMonth) {
      store.put({ ...row, isFrozen: true });
    }
  }

  const current = (existingRows as MonthlyScore[]).find((row) => row.yearMonth === yearMonth);
  const base: MonthlyScore = current ?? {
    id: rowId(childId, subjectId, yearMonth),
    childId,
    subjectId,
    yearMonth,
    attemptsCount: 0,
    correctCount: 0,
    isFrozen: false,
    lastUpdatedAt: timestamp,
  };

  if (base.attemptsCount < MAX_ATTEMPTS_PER_MONTH) {
    store.put({
      ...base,
      attemptsCount: base.attemptsCount + 1,
      correctCount: base.correctCount + (correct ? 1 : 0),
      lastUpdatedAt: timestamp,
    });
  } else if (!current) {
    store.put(base);
  }
}

/**
 * Same as `putMonthlyScoreForAnswer`, in its own transaction (contracts/progress-store.md).
 */
export async function upsertMonthlyScoreForAnswer(
  childId: string,
  subjectId: string,
  timestamp: number,
  correct: boolean,
): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(MONTHLY_SCORES_STORE, "readwrite");
  await putMonthlyScoreForAnswer(tx, childId, subjectId, timestamp, correct);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** All months with activity for `(childId, subjectId)`, chronological order (data-model.md). */
export async function getMonthlyScores(
  childId: string,
  subjectId: string,
): Promise<MonthlyScore[]> {
  const db = await openDatabase();
  const tx = db.transaction(MONTHLY_SCORES_STORE, "readonly");
  const index = tx.objectStore(MONTHLY_SCORES_STORE).index(CHILD_SUBJECT_INDEX);
  const rows = await requestToPromise(index.getAll(IDBKeyRange.only([childId, subjectId])));
  return (rows as MonthlyScore[]).sort((a, b) => (a.yearMonth < b.yearMonth ? -1 : 1));
}

/** The row for `yearMonth`, or `undefined` if no activity yet that month (contracts). */
export async function getCurrentMonthScore(
  childId: string,
  subjectId: string,
  yearMonth: string,
): Promise<MonthlyScore | undefined> {
  const db = await openDatabase();
  const tx = db.transaction(MONTHLY_SCORES_STORE, "readonly");
  const store = tx.objectStore(MONTHLY_SCORES_STORE);
  const row = await requestToPromise(store.get(rowId(childId, subjectId, yearMonth)));
  return row as MonthlyScore | undefined;
}
