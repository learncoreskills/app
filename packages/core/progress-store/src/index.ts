import { getRecentAnswers, insertAnsweredQuestion } from "./answered-questions.js";
import { ANSWERED_QUESTIONS_STORE, CHILD_SUBJECT_INDEX, openDatabase } from "./database.js";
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
}

/**
 * Appends one answered-question entry for `(childId, subjectId)`, trimming to the 50 most recent
 * (FR-002). For now (Phase 3/US1) this only records the answer; Phase 4 (US2) extends this to also
 * update the current-month score in the same transaction (contracts/progress-store.md).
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
  };
  await insertAnsweredQuestion(entry);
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

export { getRecentAnswers };
export type { AnsweredQuestionEntry };
