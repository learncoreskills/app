import type { MasterySignal } from "@learncoreskills/plugin-engine";

/** The current, in-memory shape any supported schema version is migrated up to on parse. */
export interface ChildExportProfile {
  id: string;
  alias: string;
  createdAt: number;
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
  profile: ChildExportProfile;
  masterySignals: MasterySignal[];
}

/** The current schema version this app's exporter always writes. */
export const CURRENT_SCHEMA_VERSION = 1;
