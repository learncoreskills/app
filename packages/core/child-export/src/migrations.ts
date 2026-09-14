/** One version-bump step: fromVersion's shape -> fromVersion+1's shape. Pure. */
export interface Migration {
  fromVersion: number;
  migrate(data: unknown): unknown;
}

/**
 * Ordered, one entry per version bump ever shipped. Empty today — schema v1 is the only version
 * that has ever existed. Adding schema v2 later means appending a `{ fromVersion: 1, migrate }`
 * step here, never editing this file's existing entries (contracts/child-export-file.md).
 */
export const migrations: Migration[] = [];

/**
 * The oldest schema version this app's importer still accepts. Dropping support for a version
 * means removing its migration step above AND raising this constant, in the same change
 * (FR-005's "deliberate, documented decision" requirement) — never a side effect of an unrelated
 * change.
 */
export const OLDEST_SUPPORTED_SCHEMA_VERSION = 1;
