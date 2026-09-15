import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { CURRENT_SCHEMA_VERSION, type ChildExportFileV3, type ChildExportProfile } from "./types.js";

/**
 * Builds the current-version export file for one child. Pure — takes already-loaded data, does
 * no localStorage/File I/O itself (that's the caller's job, in apps/web/src/io/exportChild.ts).
 * Always writes CURRENT_SCHEMA_VERSION; there is no "export as an older version" mode
 * (contracts/child-export-file.md "Producer side"). Accepts a structural `ChildExportProfile`
 * rather than importing `@learncoreskills/profiles`'s `ChildProfile` type directly — this package
 * has no DOM lib (tsconfig.base.json), and `profiles.ts`'s `crypto.randomUUID()` call would
 * otherwise be type-checked transitively under this package's stricter lib set; the two types are
 * structurally identical, so callers (e.g. apps/web/src/io/exportChild.ts) can pass a real
 * `ChildProfile` straight through with no conversion. `currentGrade` is normalized to an explicit
 * `null` here when absent — the file always carries the field even though the flexible
 * `ChildExportProfile` carrier type leaves it optional (types.ts).
 */
export function serializeChildExport(
  profile: ChildExportProfile,
  masterySignals: MasterySignal[],
): ChildExportFileV3 {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: Date.now(),
    profile: {
      id: profile.id,
      alias: profile.alias,
      createdAt: profile.createdAt,
      currentGrade: profile.currentGrade ?? null,
    },
    masterySignals,
  };
}
