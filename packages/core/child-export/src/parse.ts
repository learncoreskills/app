import type { MasterySignal } from "@learncoreskills/plugin-engine";

import { migrations, OLDEST_SUPPORTED_SCHEMA_VERSION } from "./migrations.js";
import { CURRENT_SCHEMA_VERSION, type ChildExportFileV1, type ChildExportProfile } from "./types.js";

export interface ParsedChildExport {
  profile: ChildExportProfile;
  masterySignals: MasterySignal[];
}

export type ParseResult =
  | { ok: true; data: ParsedChildExport }
  | { ok: false; reason: "unsupported-newer-version" | "unsupported-older-version" | "invalid-shape" };

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isValidShape(
  data: unknown,
): data is Omit<ChildExportFileV1, "schemaVersion" | "exportedAt"> {
  // Defensive: `data` here is always `migrated`, which (with today's empty migrations array) is
  // always `raw`, already known to be a non-null object by the time parseChildExport calls this.
  // Guards against a future migration step ever producing something other than an object.
  /* v8 ignore next 2 */
  if (typeof data !== "object" || data === null) return false;
  const candidate = data as Record<string, unknown>;

  const profile = candidate.profile;
  if (typeof profile !== "object" || profile === null) return false;
  const p = profile as Record<string, unknown>;
  if (typeof p.id !== "string" || p.id.length === 0) return false;
  if (typeof p.alias !== "string") return false;
  if (typeof p.createdAt !== "number") return false;

  return Array.isArray(candidate.masterySignals);
}

/**
 * Parses a raw, untrusted value (already JSON.parse-d) into a current-shape parsed export, per
 * contracts/child-export-file.md's "Consumer side". Never throws — every failure path is a
 * returned `ok: false`. Reading the file and JSON.parse-ing its text is the caller's job
 * (apps/web/src/io/importChild.ts), which is why "unreadable" is not one of the reasons returned
 * here.
 */
export function parseChildExport(raw: unknown): ParseResult {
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
  // Unreachable today: CURRENT_SCHEMA_VERSION === OLDEST_SUPPORTED_SCHEMA_VERSION === 1, and
  // schemaVersion is already known positive, so 1 is the only value that reaches this line.
  // Becomes reachable — and coverable — the moment OLDEST_SUPPORTED_SCHEMA_VERSION is ever
  // raised past 1 (dropping support for an old version, per migrations.ts).
  /* v8 ignore next 3 */
  if (schemaVersion < OLDEST_SUPPORTED_SCHEMA_VERSION) {
    return { ok: false, reason: "unsupported-older-version" };
  }

  let migrated: unknown = raw;
  let version = schemaVersion;
  while (version < CURRENT_SCHEMA_VERSION) {
    // Unreachable today for the same reason as the guard above — the loop only ever runs once a
    // real schema v2+ exists and a file declares an older, still-supported version.
    /* v8 ignore start */
    const step = migrations.find((m) => m.fromVersion === version);
    if (!step) {
      // No migration path registered from this (in-range) version — treat as unsupported rather
      // than guess at the shape.
      return { ok: false, reason: "unsupported-older-version" };
    }
    migrated = step.migrate(migrated);
    version += 1;
    /* v8 ignore stop */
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
      },
      masterySignals: migrated.masterySignals as MasterySignal[],
    },
  };
}
