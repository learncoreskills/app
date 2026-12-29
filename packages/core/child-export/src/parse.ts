import type { AnsweredQuestionEntry, MonthlyScore } from "@learncoreskills/progress-store";

import { migrations, OLDEST_SUPPORTED_SCHEMA_VERSION, type MigrationContext } from "./migrations.js";
import { CURRENT_SCHEMA_VERSION, type ChildExportFileV5 } from "./types.js";

export interface ParsedChildExport {
  profile: ChildExportFileV5["profile"];
  /** Up to 50 most recent per subject (contracts/progress-store.md) — the caller restores these
   *  into `progress-store` (e.g. via its insert functions), `parseChildExport` itself does no I/O. */
  recentAnswers: AnsweredQuestionEntry[];
  monthlyScores: MonthlyScore[];
  /** The child's quest as it was exported (095), untrusted: the app validates it. Absent in older files. */
  quest?: unknown;
}

export type ParseResult =
  | { ok: true; data: ParsedChildExport }
  | { ok: false; reason: "unsupported-newer-version" | "unsupported-older-version" | "invalid-shape" };

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isValidCurrentGrade(value: unknown): value is "P" | 1 | 2 | 3 | 4 | 5 | null {
  return (
    value === null ||
    value === "P" ||
    (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5)
  );
}

function isValidBirthYear(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === "number" && Number.isInteger(value) && value >= 1900 && value <= 2200)
  );
}

function isValidShape(
  data: unknown,
): data is Omit<ChildExportFileV5, "schemaVersion" | "exportedAt"> {
  // Defensive: `data` here is always `migrated`, which is always a non-null object by the time
  // parseChildExport calls this (either `raw` itself, already checked, or this file's own
  // migrate() output, which always spreads into an object). Guards against a future migration
  // step ever producing something other than an object.
  /* v8 ignore next 2 */
  if (typeof data !== "object" || data === null) return false;
  const candidate = data as Record<string, unknown>;

  const profile = candidate.profile;
  if (typeof profile !== "object" || profile === null) return false;
  const p = profile as Record<string, unknown>;
  if (typeof p.id !== "string" || p.id.length === 0) return false;
  if (typeof p.alias !== "string") return false;
  if (typeof p.createdAt !== "number") return false;
  if (!isValidCurrentGrade(p.currentGrade)) return false;
  if (!isValidBirthYear(p.birthYear)) return false;

  return Array.isArray(candidate.recentAnswers) && Array.isArray(candidate.monthlyScores);
}

/**
 * Parses a raw, untrusted value (already JSON.parse-d) into a current-shape parsed export, per
 * contracts/child-export-file.md's "Consumer side". Never throws — every failure path is a
 * returned `ok: false`. Reading the file and JSON.parse-ing its text is the caller's job
 * (apps/web/src/io/importChild.ts), which is why "unreadable" is not one of the reasons returned
 * here. `resolveSubjectId` is only consulted when migrating a pre-v4 file (whose signals only
 * carry `competencyId`, not `subjectId` — migrations.ts's `3 -> 4` step); it is unused when
 * `raw` is already schema v4. Defaults to resolving nothing, matching
 * `progress-store`'s `migrateFromLocalStorageIfNeeded` default (a signal that can't be resolved
 * is dropped, never guessed).
 */
export function parseChildExport(
  raw: unknown,
  resolveSubjectId: MigrationContext["resolveSubjectId"] = () => undefined,
  resolveCompetencyIds: MigrationContext["resolveCompetencyIds"] = () => [],
): ParseResult {
  if (typeof raw !== "object" || raw === null) {
    return { ok: false, reason: "invalid-shape" };
  }

  const schemaVersion = (raw as Record<string, unknown>).schemaVersion;
  if (!isPositiveInteger(schemaVersion)) {
    return { ok: false, reason: "invalid-shape" };
  }
  if (schemaVersion > CURRENT_SCHEMA_VERSION) {
    return { ok: false, reason: "unsupported-newer-version" };
  }
  // Unreachable today: OLDEST_SUPPORTED_SCHEMA_VERSION is 1, and schemaVersion is already known
  // positive, so this only fires once a future change drops support for an old version (raises
  // OLDEST_SUPPORTED_SCHEMA_VERSION past 1, per migrations.ts) and an even-older file is imported.
  /* v8 ignore next 3 */
  if (schemaVersion < OLDEST_SUPPORTED_SCHEMA_VERSION) {
    return { ok: false, reason: "unsupported-older-version" };
  }

  let migrated: unknown = raw;
  let version = schemaVersion;
  while (version < CURRENT_SCHEMA_VERSION) {
    const step = migrations.find((m) => m.fromVersion === version);
    if (!step) {
      // No migration path registered from this (in-range) version — treat as unsupported rather
      // than guess at the shape. Unreachable today: every version between
      // OLDEST_SUPPORTED_SCHEMA_VERSION and CURRENT_SCHEMA_VERSION has a registered step; becomes
      // reachable only if a future version bump ships without adding its migration step.
      /* v8 ignore next 2 */
      return { ok: false, reason: "unsupported-older-version" };
    }
    migrated = step.migrate(migrated, { resolveSubjectId, resolveCompetencyIds });
    version += 1;
  }

  if (!isValidShape(migrated)) {
    return { ok: false, reason: "invalid-shape" };
  }

  return {
    ok: true,
    data: {
      profile: {
        id: migrated.profile.id,
        alias: migrated.profile.alias,
        createdAt: migrated.profile.createdAt,
        currentGrade: migrated.profile.currentGrade,
        ...(migrated.profile.birthYear !== undefined && { birthYear: migrated.profile.birthYear }),
      },
      recentAnswers: migrated.recentAnswers as AnsweredQuestionEntry[],
      monthlyScores: migrated.monthlyScores as MonthlyScore[],
      ...(migrated.quest !== undefined && { quest: migrated.quest }),
    },
  };
}
