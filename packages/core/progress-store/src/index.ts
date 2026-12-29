import { getChildAnswers, getRecentAnswers, putAnsweredQuestion } from "./answered-questions.js";
import {
  ANSWERED_QUESTIONS_STORE,
  CHILD_SUBJECT_INDEX,
  MONTHLY_SCORES_STORE,
  openDatabase,
} from "./database.js";
import { migrateFromLocalStorageIfNeeded } from "./migrate-from-local-storage.js";
import { getCurrentMonthScore, getMonthlyScores, putMonthlyScoreForAnswer } from "./monthly-scores.js";
import { restoreProgress } from "./restore.js";
import type { AnsweredQuestionEntry } from "./types.js";

export interface RecordAnswerInput {
  childId: string;
  subjectId: string;
  competencyId: string;
  grade: number;
  questionId: string;
  correctAnswer: string | number;
  submittedAnswer: string | number;
  correct: boolean;
  timestamp: number;
  timeTakenMs?: number;
  activityKey?: string;
  attempts?: number;
  help?: "hint" | "power";
  misconception?: string;
}

/**
 * Appends one answered-question entry for `(childId, subjectId)`, trimming to the 50 most recent
 * (FR-002), and updates that child/subject's current-month score (FR-004), freezing the previous
 * month's row first if the calendar month has rolled over (FR-005). Both effects happen in one
 * shared IndexedDB transaction — a caller never observes one without the other
 * (contracts/progress-store.md).
 */
export async function recordAnswer(input: RecordAnswerInput): Promise<void> {
  const entry: AnsweredQuestionEntry = {
    id: `${input.childId}:${input.subjectId}:${input.timestamp}:${input.questionId}`,
    childId: input.childId,
    subjectId: input.subjectId,
    competencyId: input.competencyId,
    grade: input.grade,
    questionId: input.questionId,
    correctAnswer: input.correctAnswer,
    submittedAnswer: input.submittedAnswer,
    correct: input.correct,
    timestamp: input.timestamp,
    ...(input.timeTakenMs !== undefined ? { timeTakenMs: input.timeTakenMs } : {}),
    ...(input.activityKey !== undefined ? { activityKey: input.activityKey } : {}),
    ...(input.attempts !== undefined ? { attempts: input.attempts } : {}),
    ...(input.help !== undefined ? { help: input.help } : {}),
    ...(input.misconception !== undefined ? { misconception: input.misconception } : {}),
  };

  const db = await openDatabase();
  const tx = db.transaction([ANSWERED_QUESTIONS_STORE, MONTHLY_SCORES_STORE], "readwrite");

  await putAnsweredQuestion(tx, entry);
  await putMonthlyScoreForAnswer(tx, input.childId, input.subjectId, input.timestamp, input.correct);

  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Distinct `subjectId` values `childId` has any `answeredQuestions` history in. */
export async function getSubjectsWithHistory(childId: string): Promise<string[]> {
  const db = await openDatabase();
  const tx = db.transaction(ANSWERED_QUESTIONS_STORE, "readonly");
  const index = tx.objectStore(ANSWERED_QUESTIONS_STORE).index(CHILD_SUBJECT_INDEX);
  const range = IDBKeyRange.bound([childId, ""], [childId, "￿"]);

  const subjectIds = new Set<string>();
  await new Promise<void>((resolve, reject) => {
    const request = index.openCursor(range);
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) {
        resolve();
        return;
      }
      const value = cursor.value as AnsweredQuestionEntry;
      subjectIds.add(value.subjectId);
      cursor.continue();
    };
    request.onerror = () => reject(request.error);
  });

  return [...subjectIds];
}

/**
 * True if IndexedDB is reachable and writable in the current environment (FR-015, contracts).
 * `apps/web` calls this once at startup; when false, the practice loop continues but the UI must
 * surface that progress is not being saved rather than silently failing on first write.
 */
export async function isStorageAvailable(): Promise<boolean> {
  try {
    await openDatabase();
    return true;
  } catch {
    return false;
  }
}

/**
 * Deletes every `answeredQuestions` and `monthlyScores` row for `childId`, in one transaction
 * (FR-016, data-model.md "Deletion cascade"). Called alongside profile removal so deleting a
 * child's profile also deletes its progress data.
 */
export async function deleteChildProgress(childId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([ANSWERED_QUESTIONS_STORE, MONTHLY_SCORES_STORE], "readwrite");

  for (const storeName of [ANSWERED_QUESTIONS_STORE, MONTHLY_SCORES_STORE]) {
    const store = tx.objectStore(storeName);
    const index = store.index(CHILD_SUBJECT_INDEX);
    const range = IDBKeyRange.bound([childId, ""], [childId, "￿"]);
    const request = index.openCursor(range);
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      cursor.delete();
      cursor.continue();
    };
  }

  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export {
  getChildAnswers,
  getRecentAnswers,
  getMonthlyScores,
  getCurrentMonthScore,
  migrateFromLocalStorageIfNeeded,
  restoreProgress,
};
export type { AnsweredQuestionEntry, MonthlyScore } from "./types.js";
