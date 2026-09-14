import { parseChildExport, type ParsedChildExport, type ParseResult } from "@learncoreskills/child-export";
import { listChildProfiles, upsertChildProfile } from "@learncoreskills/profiles";

import { writeMasterySignals } from "../storage/masterySignals.js";

type ParseFailureReason = Extract<ParseResult, { ok: false }>["reason"];

export type ImportResult =
  | { status: "imported"; childId: string }
  | { status: "conflict"; parsed: ParsedChildExport }
  | { status: "error"; reason: ParseFailureReason | "unreadable" };

/** FileReader is used instead of File.text() for parity with older/limited environments. */
function readFileText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error as Error);
    reader.readAsText(file);
  });
}

/**
 * Reads and parses a selected file, per contracts/child-export-file.md's "Consumer side". Reading
 * the file and JSON.parse-ing its text — the two failure modes surfaced as "unreadable" — happen
 * here, before handing off to the pure `parseChildExport`. When the parsed profile's `id` already
 * matches an existing local profile, nothing is written yet — the caller must resolve the
 * conflict via `importAsNewProfile`/`importReplacingExisting` (research.md Decision 5, FR-008).
 */
export async function importChild(file: File): Promise<ImportResult> {
  let text: string;
  try {
    text = await readFileText(file);
  } catch {
    return { status: "error", reason: "unreadable" };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { status: "error", reason: "unreadable" };
  }

  const result = parseChildExport(raw);
  if (!result.ok) {
    return { status: "error", reason: result.reason };
  }

  const alreadyExists = listChildProfiles(window.localStorage).some(
    (child) => child.id === result.data.profile.id,
  );
  if (alreadyExists) {
    return { status: "conflict", parsed: result.data };
  }

  upsertChildProfile(window.localStorage, result.data.profile);
  writeMasterySignals(result.data.profile.id, result.data.masterySignals);
  return { status: "imported", childId: result.data.profile.id };
}

/** Resolves an import conflict by writing the parsed data as a brand-new profile (fresh id), leaving the existing profile with the colliding id untouched. */
export function importAsNewProfile(parsed: ParsedChildExport): string {
  const newId = crypto.randomUUID();
  upsertChildProfile(window.localStorage, { ...parsed.profile, id: newId });
  writeMasterySignals(newId, parsed.masterySignals);
  return newId;
}

/** Resolves an import conflict by overwriting the existing profile that shares the parsed data's id. */
export function importReplacingExisting(parsed: ParsedChildExport): string {
  upsertChildProfile(window.localStorage, parsed.profile);
  writeMasterySignals(parsed.profile.id, parsed.masterySignals);
  return parsed.profile.id;
}
