import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { childStorageKey, type ChildProfile, type KeyValueStore, type ProfilesState } from "@learncoreskills/profiles";

import { insertAnsweredQuestion } from "./answered-questions.js";
import { META_STORE, openDatabase } from "./database.js";
import { upsertMonthlyScoreForAnswer } from "./monthly-scores.js";
import type { AnsweredQuestionEntry, MetaMigrationRow } from "./types.js";

const PROFILES_KEY = "learncoreskills.profiles";
const MASTERY_SIGNALS_KEY = "mastery-signals";
const MIGRATION_MARKER_ID: MetaMigrationRow["id"] = "localStorageMigration";

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Migrates one parsed, untrusted signal record from the pre-rename shape (`tier`) to the current
 * shape (`grade`) — mirrors `apps/web/src/storage/masterySignals.ts`'s `migrateStoredSignal`
 * (research.md "One-time migration reads old localStorage keys directly"), duplicated here since
 * `progress-store` cannot depend on the app.
 */
function migrateStoredSignal(raw: unknown): MasterySignal {
  const record = raw as Record<string, unknown>;
  if (typeof record.tier === "number" && typeof record.grade !== "number") {
    const { tier, ...rest } = record;
    return { ...rest, grade: tier } as MasterySignal;
  }
  return raw as MasterySignal;
}

/** True only for a signal with everything `AnsweredQuestionEntry`/monthly scoring need — a legacy
 *  signal recorded before `correctAnswer`/`submittedAnswer` existed is skipped, never fabricated. */
function isComplete(signal: MasterySignal): boolean {
  return (
    typeof signal.competencyId === "string" &&
    typeof signal.grade === "number" &&
    typeof signal.correct === "boolean" &&
    typeof signal.timestamp === "number" &&
    typeof signal.questionId === "string" &&
    (typeof signal.correctAnswer === "string" || typeof signal.correctAnswer === "number") &&
    (typeof signal.submittedAnswer === "string" || typeof signal.submittedAnswer === "number")
  );
}

function readLegacyProfileIds(store: KeyValueStore): string[] {
  const raw = store.getItem(PROFILES_KEY);
  if (!raw) return [];
  const state = JSON.parse(raw) as ProfilesState;
  return state.children.map((child: ChildProfile) => child.id);
}

function readLegacySignals(store: KeyValueStore, childId: string): MasterySignal[] {
  const raw = store.getItem(childStorageKey(childId, MASTERY_SIGNALS_KEY));
  if (!raw) return [];
  const parsed = JSON.parse(raw) as unknown[];
  return parsed.map(migrateStoredSignal).filter(isComplete);
}

/**
 * Idempotent, one-time carry-over of existing `localStorage` data into `progress-store`
 * (FR-009/FR-010). No-ops immediately if already run (`meta` store marker present). If no legacy
 * `learncoreskills.profiles` key exists (new user), writes the marker directly with no other
 * writes. `resolveSubjectId` maps a legacy signal's `competencyId` to the `subjectId` every
 * `AnsweredQuestionEntry`/`MonthlyScore` row requires — `progress-store` has no competency catalog
 * of its own (data-model.md), so the caller (`apps/web`, which does) supplies it; a signal whose
 * competency can't be resolved is skipped rather than guessed (never fabricated data).
 */
export async function migrateFromLocalStorageIfNeeded(
  resolveSubjectId: (competencyId: string) => string | undefined = () => undefined,
  store: KeyValueStore = window.localStorage,
): Promise<void> {
  const db = await openDatabase();

  const alreadyMigrated = await requestToPromise(
    db.transaction(META_STORE, "readonly").objectStore(META_STORE).get(MIGRATION_MARKER_ID),
  );
  if (alreadyMigrated) return;

  const childIds = readLegacyProfileIds(store);

  for (const childId of childIds) {
    const signals = readLegacySignals(store, childId);
    for (const signal of signals) {
      const subjectId = resolveSubjectId(signal.competencyId);
      if (subjectId === undefined) continue;

      const entry: AnsweredQuestionEntry = {
        id: `${childId}:${subjectId}:${signal.timestamp}:${signal.questionId}`,
        childId,
        subjectId,
        competencyId: signal.competencyId,
        grade: signal.grade,
        questionId: signal.questionId,
        correctAnswer: signal.correctAnswer,
        submittedAnswer: signal.submittedAnswer,
        correct: signal.correct,
        timestamp: signal.timestamp,
      };
      await insertAnsweredQuestion(entry);
      await upsertMonthlyScoreForAnswer(childId, subjectId, signal.timestamp, signal.correct);
    }
  }

  const marker: MetaMigrationRow = { id: MIGRATION_MARKER_ID, completedAt: Date.now() };
  const markerTx = db.transaction(META_STORE, "readwrite");
  markerTx.objectStore(META_STORE).put(marker);
  await new Promise<void>((resolve, reject) => {
    markerTx.oncomplete = () => resolve();
    markerTx.onerror = () => reject(markerTx.error);
  });
}
