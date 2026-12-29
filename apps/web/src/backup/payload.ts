import {
  parseChildExport,
  serializeChildExport,
  type ParsedChildExport,
} from "@learncoreskills/child-export";
import { listChildProfiles } from "@learncoreskills/profiles";

import { mathTipsKey } from "../storage/mathTipsProgress.js";
import { questForExport } from "../storage/quest.js";

export const PAYLOAD_VERSION = 1;

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Resolvers = {
  resolveSubjectId?: Parameters<typeof parseChildExport>[1];
  resolveCompetencyIds?: Parameters<typeof parseChildExport>[2];
};

export interface BackupPayload {
  v: typeof PAYLOAD_VERSION;
  children: Array<{ export: unknown; mathTips: unknown | null }>;
}

export interface RestoredChild {
  parsed: ParsedChildExport;
  /** Raw math-tips progress JSON string, or null when the child had none. */
  mathTips: string | null;
}

export type SplitResult = { ok: true; children: RestoredChild[] } | { ok: false; reason: "invalid-shape" };

function readJson(storage: StorageLike, key: string): unknown | null {
  try {
    const raw = storage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Builds the all-children payload (JSON string) from every local profile plus its math-tips progress. */
export async function buildBackupPayload(storage: StorageLike): Promise<string> {
  const profiles = listChildProfiles(storage as Storage);
  const children: BackupPayload["children"] = [];
  for (const profile of profiles) {
    children.push({
      export: await serializeChildExport(profile, questForExport(profile.id)),
      mathTips: readJson(storage, mathTipsKey(profile.id)),
    });
  }
  const payload: BackupPayload = { v: PAYLOAD_VERSION, children };
  return JSON.stringify(payload);
}

/** Validates a decrypted payload with the existing child-export parser; touches no local data. */
export function splitBackupPayload(plaintext: string, resolvers: Resolvers = {}): SplitResult {
  let raw: unknown;
  try {
    raw = JSON.parse(plaintext);
  } catch {
    return { ok: false, reason: "invalid-shape" };
  }
  if (typeof raw !== "object" || raw === null) return { ok: false, reason: "invalid-shape" };
  const p = raw as Record<string, unknown>;
  if (p.v !== PAYLOAD_VERSION || !Array.isArray(p.children)) return { ok: false, reason: "invalid-shape" };

  const children: RestoredChild[] = [];
  for (const entry of p.children as unknown[]) {
    if (typeof entry !== "object" || entry === null) return { ok: false, reason: "invalid-shape" };
    const item = entry as Record<string, unknown>;
    const parsed = parseChildExport(item.export, resolvers.resolveSubjectId, resolvers.resolveCompetencyIds);
    if (!parsed.ok) return { ok: false, reason: "invalid-shape" };
    const tips = item.mathTips;
    if (tips !== null && tips !== undefined && (typeof tips !== "object" || Array.isArray(tips))) {
      return { ok: false, reason: "invalid-shape" };
    }
    children.push({ parsed: parsed.data, mathTips: tips ? JSON.stringify(tips) : null });
  }
  return { ok: true, children };
}

/** Writes a child's math-tips progress back to storage (call after the child itself is restored). */
export function restoreMathTips(storage: StorageLike, childId: string, mathTips: string | null): void {
  if (mathTips !== null) storage.setItem(mathTipsKey(childId), mathTips);
}
