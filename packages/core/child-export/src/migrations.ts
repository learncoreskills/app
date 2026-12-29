import type { MasterySignal } from "@learncoreskills/plugin-engine";
import type { AnsweredQuestionEntry, MonthlyScore } from "@learncoreskills/progress-store";

/**
 * Context available to a migration step beyond the raw file data. Only the `3 -> 4` step uses it
 * today: mapping a legacy signal's `competencyId` to the `subjectId` every `AnsweredQuestionEntry`
 * / `MonthlyScore` row requires (data-model.md "subjectId is denormalized") — `child-export` has
 * no subject catalog of its own, so the caller (`apps/web`, which does) supplies it, mirroring
 * `progress-store`'s `migrateFromLocalStorageIfNeeded(resolveSubjectId, ...)`. A signal whose
 * competency can't be resolved is dropped rather than guessed (never fabricated data).
 */
export interface MigrationContext {
  resolveSubjectId: (competencyId: string) => string | undefined;
  /**
   * 057: maps an old competency id to the skill competency ids it credits (the progress alias map),
   * injected by `apps/web` — this package never imports the subject package. Returns `[]` for an id
   * with no mapping. Never used to rewrite or drop an id (old ids are resolved at read time).
   */
  resolveCompetencyIds: (competencyId: string) => readonly string[];
}

/** One version-bump step: fromVersion's shape -> fromVersion+1's shape. Pure (given its context). */
export interface Migration {
  fromVersion: number;
  migrate(data: unknown, context: MigrationContext): unknown;
}

const MAX_ANSWERS_PER_SUBJECT = 50;
const MAX_ATTEMPTS_PER_MONTH = 50;

/** Device-local `YYYY-MM` for a Unix epoch millisecond timestamp — mirrors
 *  `progress-store`'s `yearMonthFor` (data-model.md "monthlyScores"). */
function yearMonthFor(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

/** Oldest first: by `timestamp`, tie-broken by `id` — mirrors `progress-store`'s
 *  `byOldestFirst` (data-model.md "Retention rule"). */
function byOldestFirst(a: AnsweredQuestionEntry, b: AnsweredQuestionEntry): number {
  if (a.timestamp !== b.timestamp) return a.timestamp - b.timestamp;
  return a.id < b.id ? -1 : 1;
}

function isCompleteSignal(signal: MasterySignal): boolean {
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

/**
 * Replays an unbounded, chronologically-unsorted `masterySignals` array through the same
 * last-50-per-subject retention rule and monthly freeze/bucketing rule `progress-store` itself
 * applies at write time (data-model.md "Retention rule", "Freeze rule") — so a migrated v4 export
 * matches what live usage would have produced. Signals are replayed oldest-first so bucketing sees
 * them in the same order `recordAnswer` would have.
 */
function replaySignalsIntoV4(
  signals: MasterySignal[],
  resolveSubjectId: (competencyId: string) => string | undefined,
): { recentAnswers: AnsweredQuestionEntry[]; monthlyScores: MonthlyScore[] } {
  const answersBySubject = new Map<string, AnsweredQuestionEntry[]>();
  const scoresBySubjectMonth = new Map<string, MonthlyScore>();

  const ordered = signals
    .filter(isCompleteSignal)
    .map((signal) => ({ signal, subjectId: resolveSubjectId(signal.competencyId) }))
    .filter((entry): entry is { signal: MasterySignal; subjectId: string } => entry.subjectId !== undefined)
    .sort((a, b) => a.signal.timestamp - b.signal.timestamp);

  for (const { signal, subjectId } of ordered) {
    const entry: AnsweredQuestionEntry = {
      id: `${subjectId}:${signal.timestamp}:${signal.questionId}`,
      childId: "", // filled in by the caller once the profile id is known (serialize.ts/parse.ts)
      subjectId,
      competencyId: signal.competencyId,
      grade: signal.grade,
      questionId: signal.questionId,
      correctAnswer: signal.correctAnswer,
      submittedAnswer: signal.submittedAnswer,
      correct: signal.correct,
      timestamp: signal.timestamp,
    };

    const existing = answersBySubject.get(subjectId) ?? [];
    existing.push(entry);
    if (existing.length > MAX_ANSWERS_PER_SUBJECT) {
      existing.sort(byOldestFirst);
      existing.shift();
    }
    answersBySubject.set(subjectId, existing);

    const yearMonth = yearMonthFor(signal.timestamp);
    for (const [key, score] of scoresBySubjectMonth) {
      if (score.subjectId === subjectId && !score.isFrozen && score.yearMonth !== yearMonth) {
        scoresBySubjectMonth.set(key, { ...score, isFrozen: true });
      }
    }
    const scoreKey = `${subjectId}:${yearMonth}`;
    const base = scoresBySubjectMonth.get(scoreKey) ?? {
      id: `${subjectId}:${yearMonth}`,
      childId: "",
      subjectId,
      yearMonth,
      attemptsCount: 0,
      correctCount: 0,
      isFrozen: false,
      lastUpdatedAt: signal.timestamp,
    };
    if (base.attemptsCount < MAX_ATTEMPTS_PER_MONTH) {
      scoresBySubjectMonth.set(scoreKey, {
        ...base,
        attemptsCount: base.attemptsCount + 1,
        correctCount: base.correctCount + (signal.correct ? 1 : 0),
        lastUpdatedAt: signal.timestamp,
      });
    }
  }

  const recentAnswers = [...answersBySubject.values()].flat().sort((a, b) => b.timestamp - a.timestamp);
  const monthlyScores = [...scoresBySubjectMonth.values()].sort((a, b) =>
    a.yearMonth < b.yearMonth ? -1 : 1,
  );
  return { recentAnswers, monthlyScores };
}

/**
 * Ordered, one entry per version bump ever shipped. Dropping support for a version means removing
 * its step here AND raising `OLDEST_SUPPORTED_SCHEMA_VERSION` below, in the same change — never
 * editing an existing entry in place (contracts/child-export-file.md).
 */
export const migrations: Migration[] = [
  {
    // v1 -> v2 (012-progression-radar-chart): v1 predates `currentGrade` entirely, so `null`
    // ("not yet set") is the only correct reading of a v1 file — matches how a real device with
    // no grade set behaves today.
    fromVersion: 1,
    migrate(data) {
      const v1 = data as { profile: Record<string, unknown> } & Record<string, unknown>;
      return { ...v1, profile: { ...v1.profile, currentGrade: null } };
    },
  },
  {
    // v2 -> v3 (015-mixed-operations-grade-rename): each masterySignals[i].tier is renamed to
    // .grade — the value carries over unchanged, only the key name changes (data-model.md §2b).
    fromVersion: 2,
    migrate(data) {
      const v2 = data as { masterySignals: unknown[] } & Record<string, unknown>;
      return {
        ...v2,
        masterySignals: v2.masterySignals.map((signal) => {
          const { tier, ...rest } = signal as Record<string, unknown>;
          return { ...rest, grade: tier };
        }),
      };
    },
  },
  {
    // v3 -> v4 (032-indexeddb-persistence): the unbounded `masterySignals` array is replayed
    // through the same last-50-per-subject / monthly-freeze rules `progress-store` applies at
    // write time, producing `recentAnswers` + `monthlyScores` (data-model.md, contracts). A signal
    // whose competencyId can't be resolved to a subjectId (context.resolveSubjectId) is dropped,
    // never guessed.
    fromVersion: 3,
    migrate(data, context) {
      const v3 = data as { profile: { id: string } } & Record<string, unknown>;
      const signals = v3.masterySignals as MasterySignal[];
      const { recentAnswers, monthlyScores } = replaySignalsIntoV4(signals, context.resolveSubjectId);
      const childId = v3.profile.id;
      const { masterySignals, ...rest } = v3;
      void masterySignals;
      return {
        ...rest,
        recentAnswers: recentAnswers.map((entry) => ({ ...entry, childId })),
        monthlyScores: monthlyScores.map((score) => ({ ...score, childId })),
      };
    },
  },
  {
    // v4 -> v5 (057-detailed-syllabus-migration): skills replace per-activity competencies. Per the
    // decision to resolve ids at read time, rows are kept exactly as exported: `competencyId` stays
    // the old id (so the 50-answer retention and the monthly-score replay are untouched), and an id
    // the alias map does not know is kept as-is, never dropped (unlike the 3 -> 4 step). Idempotent:
    // running it again returns an equal value.
    fromVersion: 4,
    migrate(data) {
      const v4 = data as { recentAnswers?: unknown } & Record<string, unknown>;
      return { ...v4, recentAnswers: Array.isArray(v4.recentAnswers) ? [...v4.recentAnswers] : v4.recentAnswers };
    },
  },
];

/**
 * The oldest schema version this app's importer still accepts. Dropping support for a version
 * means removing its migration step above AND raising this constant, in the same change
 * (FR-005's "deliberate, documented decision" requirement) — never a side effect of an unrelated
 * change.
 */
export const OLDEST_SUPPORTED_SCHEMA_VERSION = 1;
