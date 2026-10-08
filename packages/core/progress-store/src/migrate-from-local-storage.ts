import type { MasterySignal } from "@learncoreskills/plugin-engine";
import { childStorageKey, type ChildProfile, type KeyValueStore, type ProfilesState } from "@learncoreskills/profiles";

import { applyRetention, getChildAnswers } from "./answered-questions.js";
import { ANSWERED_QUESTIONS_STORE, META_STORE, openDatabase } from "./database.js";
import { upsertMonthlyScoreForAnswer } from "./monthly-scores.js";
import type { AnsweredQuestionEntry, MetaMigrationRow } from "./types.js";

const PROFILES_KEY = "learncoreskills.profiles";
const MASTERY_SIGNALS_KEY = "mastery-signals";
const MIGRATION_MARKER_ID: MetaMigrationRow["id"] = "localStorageMigration";
const SIGNALS_V2_MARKER_ID: MetaMigrationRow["id"] = "signalsV2Migration";

type RemovableStore = KeyValueStore & { removeItem?(key: string): void };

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

/** A legacy signal needs only the fields the retention bucket and display use; a missing
 *  `correctAnswer`/`submittedAnswer` (recorded before they existed) is stored as "". */
function isUsable(signal: MasterySignal): boolean {
  return (
    typeof signal.competencyId === "string" &&
    typeof signal.grade === "number" &&
    typeof signal.correct === "boolean" &&
    typeof signal.timestamp === "number" &&
    typeof signal.questionId === "string"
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
  return parsed.map(migrateStoredSignal).filter(isUsable);
}

function toEntry(childId: string, subjectId: string, signal: MasterySignal): AnsweredQuestionEntry {
  const extra = signal as MasterySignal & { activityKey?: string };
  const answer = (value: unknown): string | number =>
    typeof value === "string" || typeof value === "number" ? value : "";
  return {
    id: `${childId}:${subjectId}:${signal.timestamp}:${signal.questionId}`,
    childId,
    subjectId,
    competencyId: signal.competencyId,
    grade: signal.grade,
    questionId: signal.questionId,
    correctAnswer: answer(signal.correctAnswer),
    submittedAnswer: answer(signal.submittedAnswer),
    correct: signal.correct,
    timestamp: signal.timestamp,
    ...(typeof signal.timeMs === "number" ? { timeTakenMs: signal.timeMs } : {}),
    ...(typeof extra.activityKey === "string" ? { activityKey: extra.activityKey } : {}),
  };
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function putMarker(db: IDBDatabase, id: MetaMigrationRow["id"]): Promise<void> {
  const marker: MetaMigrationRow = { id, completedAt: Date.now() };
  const tx = db.transaction(META_STORE, "readwrite");
  tx.objectStore(META_STORE).put(marker);
  await txDone(tx);
}

async function hasMarker(db: IDBDatabase, id: MetaMigrationRow["id"]): Promise<boolean> {
  return Boolean(
    await requestToPromise(db.transaction(META_STORE, "readonly").objectStore(META_STORE).get(id)),
  );
}

/**
 * Imports every child's legacy `<child>:mastery-signals` log into `progress-store` (063 signalsV2),
 * keeping the 50 most recent per (competency, grade, activity) bucket, merged with rows already
 * stored. One transaction per child; the legacy key is removed only after it commits. A signal
 * whose competency cannot be resolved to a subject keeps its key (and the marker unset) so a later
 * run, with the subjects index available, can finish. Safe to repeat: ids are deterministic and
 * monthly scores are only counted for rows not already stored.
 */
async function migrateSignalsV2(
  db: IDBDatabase,
  resolveSubjectId: (competencyId: string) => string | undefined,
  store: RemovableStore,
): Promise<boolean> {
  let allDone = true;
  for (const childId of readLegacyProfileIds(store)) {
    const key = childStorageKey(childId, MASTERY_SIGNALS_KEY);
    if (store.getItem(key) === null) continue;

    let signals: MasterySignal[];
    try {
      signals = readLegacySignals(store, childId);
    } catch {
      allDone = false;
      continue;
    }
    const incoming: AnsweredQuestionEntry[] = [];
    let unresolved = false;
    for (const signal of signals) {
      const subjectId = resolveSubjectId(signal.competencyId);
      if (subjectId === undefined) unresolved = true;
      else incoming.push(toEntry(childId, subjectId, signal));
    }

    const existing = await getChildAnswers(childId);
    const existingIds = new Set(existing.map((e) => e.id));
    const merged = new Map<string, AnsweredQuestionEntry>();
    for (const entry of existing) merged.set(entry.id, entry);
    for (const entry of incoming) if (!merged.has(entry.id)) merged.set(entry.id, entry);
    const kept = applyRetention([...merged.values()]);
    const keptIds = new Set(kept.map((e) => e.id));

    const tx = db.transaction(ANSWERED_QUESTIONS_STORE, "readwrite");
    const rows = tx.objectStore(ANSWERED_QUESTIONS_STORE);
    for (const entry of kept) if (!existingIds.has(entry.id)) rows.put(entry);
    for (const id of existingIds) if (!keptIds.has(id)) rows.delete(id);
    await txDone(tx);

    for (const entry of kept) {
      if (existingIds.has(entry.id)) continue;
      await upsertMonthlyScoreForAnswer(childId, entry.subjectId, entry.timestamp, entry.correct);
    }

    if (unresolved) {
      allDone = false;
    } else {
      store.removeItem?.(key);
    }
  }
  return allDone;
}

/**
 * Idempotent carry-over of existing `localStorage` data into `progress-store`. Runs the
 * `signalsV2Migration` step (even for users whose earlier `localStorageMigration` marker exists,
 * since that run skipped incomplete signals); no-ops once its marker is present. `resolveSubjectId`
 * maps a legacy signal's `competencyId` to the `subjectId` every row requires — `progress-store`
 * has no competency catalog, so the caller supplies it.
 */
export async function migrateFromLocalStorageIfNeeded(
  resolveSubjectId: (competencyId: string) => string | undefined = () => undefined,
  store: KeyValueStore = window.localStorage,
): Promise<void> {
  const db = await openDatabase();

  if (await hasMarker(db, SIGNALS_V2_MARKER_ID)) return;

  const allDone = await migrateSignalsV2(db, resolveSubjectId, store as RemovableStore);
  if (!allDone) return;

  if (!(await hasMarker(db, MIGRATION_MARKER_ID))) await putMarker(db, MIGRATION_MARKER_ID);
  await putMarker(db, SIGNALS_V2_MARKER_ID);
}
