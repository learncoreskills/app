import { applyRetention } from "./answered-questions.js";
import {
  ANSWERED_QUESTIONS_STORE,
  CHILD_SUBJECT_INDEX,
  MONTHLY_SCORES_STORE,
  openDatabase,
} from "./database.js";
import type { AnsweredQuestionEntry, MonthlyScore } from "./types.js";

/**
 * Writes already-computed `answeredQuestions`/`monthlyScores` rows for `childId` directly, in one
 * transaction — unlike `recordAnswer`, which recomputes monthly aggregates by replaying one
 * answer at a time, this does no recomputation. Used by `@learncoreskills/child-export`'s import
 * path (contracts/progress-store.md "restore a parsed ChildExportFileV4 ... into progress-store"):
 * `recentAnswers` is only the last 50 per subject, so replaying it through `recordAnswer` would
 * under-count any historical (frozen) month whose answers fall outside that window — restoring
 * `monthlyScores` verbatim instead keeps those rows exact.
 */
export async function restoreProgress(
  childId: string,
  recentAnswers: AnsweredQuestionEntry[],
  monthlyScores: MonthlyScore[],
): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([ANSWERED_QUESTIONS_STORE, MONTHLY_SCORES_STORE], "readwrite");
  const answeredQuestionsStore = tx.objectStore(ANSWERED_QUESTIONS_STORE);
  const monthlyScoresStore = tx.objectStore(MONTHLY_SCORES_STORE);

  // Replace semantics: delete the child's existing answers first, then write the retained rows.
  const range = IDBKeyRange.bound([childId, ""], [childId, "￿"]);
  const existing = await new Promise<AnsweredQuestionEntry[]>((resolve, reject) => {
    const request = answeredQuestionsStore.index(CHILD_SUBJECT_INDEX).getAll(range);
    request.onsuccess = () => resolve(request.result as AnsweredQuestionEntry[]);
    request.onerror = () => reject(request.error);
  });
  for (const row of existing) answeredQuestionsStore.delete(row.id);

  for (const entry of applyRetention(recentAnswers.filter((e) => e.childId === childId))) {
    answeredQuestionsStore.put(entry);
  }
  for (const score of monthlyScores) {
    if (score.childId !== childId) continue;
    monthlyScoresStore.put(score);
  }

  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
