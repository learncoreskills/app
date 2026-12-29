import type { MasterySignal } from "@learncoreskills/plugin-engine";
import type { AnsweredQuestionEntry, MonthlyScore } from "@learncoreskills/progress-store";

/**
 * The current, in-memory shape any supported schema version is migrated up to on parse.
 * `currentGrade` is optional (rather than always-present) purely so a real `ChildProfile`
 * (`@learncoreskills/profiles`, whose own `currentGrade` is likewise optional for pre-existing
 * profiles) can be passed to `serializeChildExport` straight through with no conversion, per that
 * function's existing doc comment — `serializeChildExport` always normalizes it to an explicit
 * `null` when absent before writing the file (012-progression-radar-chart).
 */
export interface ChildExportProfile {
  id: string;
  alias: string;
  createdAt: number;
  currentGrade?: "P" | 1 | 2 | 3 | 4 | 5 | null;
  /** Optional, no schema bump (044-birth-year-grade research.md Decision 4); a file without it parses as before. */
  birthYear?: number | null;
}

/**
 * The versioned, portable unit of export/import for one child (data-model.md). Once shipped, a
 * given `schemaVersion`'s shape is frozen — a future change ships as a new `schemaVersion` plus a
 * migration step (packages/core/child-export/src/migrations.ts), never a silent change to this
 * shape.
 */
export interface ChildExportFileV1 {
  schemaVersion: 1;
  /** Unix epoch milliseconds when the file was produced. Informational only. */
  exportedAt: number;
  profile: Omit<ChildExportProfile, "currentGrade">;
  masterySignals: MasterySignal[];
}

/**
 * Schema v2 (012-progression-radar-chart): adds `profile.currentGrade`, always present as an
 * explicit `null` or `1..5` integer (never omitted, unlike the flexible `ChildExportProfile`
 * carrier type) — a v1 file has no such field at all and is migrated up to this shape with
 * `currentGrade: null` (`migrations.ts`).
 */
export interface ChildExportFileV2 {
  schemaVersion: 2;
  exportedAt: number;
  profile: ChildExportProfile & { currentGrade: "P" | 1 | 2 | 3 | 4 | 5 | null };
  masterySignals: MasterySignal[];
}

/**
 * Schema v3 (015-mixed-operations-grade-rename): `masterySignals[i].tier` is renamed to `.grade`
 * — a v1 or v2 file has `.tier` on every signal and is migrated up to this shape with `.grade`
 * set from the old `.tier` value (`migrations.ts`). No other shape change from v2.
 */
export interface ChildExportFileV3 {
  schemaVersion: 3;
  exportedAt: number;
  profile: ChildExportProfile & { currentGrade: "P" | 1 | 2 | 3 | 4 | 5 | null };
  masterySignals: MasterySignal[];
}

/**
 * Schema v4 (032-indexeddb-persistence): replaces the unbounded `masterySignals` array with
 * `progress-store`-sourced data — `recentAnswers` (up to 50 most recent per subject, across every
 * subject the child has history in) and `monthlyScores` (one row per calendar month with
 * activity, across every subject). A v1-v3 file's `masterySignals` becomes the seed for both,
 * migrated up via the same bounded-per-subject/monthly-bucketing rules `progress-store` itself
 * applies (`migrations.ts`).
 */
export interface ChildExportFileV4 {
  schemaVersion: 4;
  exportedAt: number;
  profile: ChildExportProfile & { currentGrade: "P" | 1 | 2 | 3 | 4 | 5 | null };
  recentAnswers: AnsweredQuestionEntry[];
  monthlyScores: MonthlyScore[];
}

/**
 * Schema v5 (057-detailed-syllabus-migration): same shape as v4. The bump marks files written after
 * skills replaced the per-activity competencies; `competencyId` values are deliberately NOT rewritten
 * (old ids stay in the file and resolve to skills at read time through the alias map).
 */
export interface ChildExportFileV5 extends Omit<ChildExportFileV4, "schemaVersion"> {
  schemaVersion: 5;
  /** Optional, no schema bump (095): the child's captain, stars and crew, opaque here and validated by the app. */
  quest?: unknown;
}

/** The current schema version this app's exporter always writes. */
export const CURRENT_SCHEMA_VERSION = 5;
