import { getMonthlyScores, getRecentAnswers, getSubjectsWithHistory } from "@learncoreskills/progress-store";

import { CURRENT_SCHEMA_VERSION, type ChildExportFileV5, type ChildExportProfile } from "./types.js";

/**
 * Builds the current-version export file for one child, reading recent answer history and
 * monthly scores from `progress-store` (data-model.md "ChildExportFileV3 ... superseded for the
 * source of masterySignals"). Unlike v1-v3's `serializeChildExport`, this reads via I/O
 * (`progress-store`'s IndexedDB calls) rather than taking already-loaded data — the caller (e.g.
 * apps/web/src/io/exportChild.ts) supplies only the profile. Always writes
 * CURRENT_SCHEMA_VERSION; there is no "export as an older version" mode
 * (contracts/child-export-file.md "Producer side"). Accepts a structural `ChildExportProfile`
 * rather than importing `@learncoreskills/profiles`'s `ChildProfile` type directly — this package
 * has no DOM lib (tsconfig.base.json), and `profiles.ts`'s `crypto.randomUUID()` call would
 * otherwise be type-checked transitively under this package's stricter lib set; the two types are
 * structurally identical, so callers can pass a real `ChildProfile` straight through with no
 * conversion. `currentGrade` is normalized to an explicit `null` here when absent — the file
 * always carries the field even though the flexible `ChildExportProfile` carrier type leaves it
 * optional (types.ts).
 */
export async function serializeChildExport(profile: ChildExportProfile, quest?: unknown): Promise<ChildExportFileV5> {
  const subjectIds = await getSubjectsWithHistory(profile.id);

  const recentAnswersBySubject = await Promise.all(
    subjectIds.map((subjectId) => getRecentAnswers(profile.id, subjectId)),
  );
  const monthlyScoresBySubject = await Promise.all(
    subjectIds.map((subjectId) => getMonthlyScores(profile.id, subjectId)),
  );

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: Date.now(),
    profile: {
      id: profile.id,
      alias: profile.alias,
      createdAt: profile.createdAt,
      currentGrade: profile.currentGrade ?? null,
      ...(profile.birthYear !== undefined && { birthYear: profile.birthYear }),
    },
    recentAnswers: recentAnswersBySubject.flat(),
    monthlyScores: monthlyScoresBySubject.flat(),
    ...(quest !== undefined && quest !== null && { quest }),
  };
}
