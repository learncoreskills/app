/** One version-bump step: fromVersion's shape -> fromVersion+1's shape. Pure. */
export interface Migration {
  fromVersion: number;
  migrate(data: unknown): unknown;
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
];

/**
 * The oldest schema version this app's importer still accepts. Dropping support for a version
 * means removing its migration step above AND raising this constant, in the same change
 * (FR-005's "deliberate, documented decision" requirement) — never a side effect of an unrelated
 * change.
 */
export const OLDEST_SUPPORTED_SCHEMA_VERSION = 1;
