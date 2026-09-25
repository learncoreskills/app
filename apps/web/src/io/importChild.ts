import { parseChildExport, type ParsedChildExport, type ParseResult } from "@learncoreskills/child-export";
import { listChildProfiles, upsertChildProfile } from "@learncoreskills/profiles";
import { restoreProgress } from "@learncoreskills/progress-store";

import { fetchSubjectsIndex } from "../domain/session/subjectsIndex.js";

type ParseFailureReason = Extract<ParseResult, { ok: false }>["reason"];

/**
 * Builds the `competencyId -> subjectId` resolver `parseChildExport` needs to migrate a pre-v4
 * file's unbounded `masterySignals` into bounded `recentAnswers`/`monthlyScores`
 * (`@learncoreskills/child-export`'s `MigrationContext`) — mirrors
 * `../storage/progressMigration.ts`'s identical resolver for `progress-store`'s own
 * localStorage migration.
 */
async function resolveSubjectIdFromIndex(): Promise<(competencyId: string) => string | undefined> {
  const indexState = await fetchSubjectsIndex();
  const competencyToSubject = new Map<string, string>();
  if (indexState.status === "loaded") {
    for (const subject of indexState.index.subjects) {
      for (const competencyId of subject.competencyIds) {
        competencyToSubject.set(competencyId, subject.subjectId);
      }
    }
  }
  return (competencyId) => competencyToSubject.get(competencyId);
}

/** Writes a parsed export's recent-history and monthly-score rows into `progress-store` verbatim
 *  for `childId` (contracts/progress-store.md "restore ... into progress-store"). */
function restoreParsedProgress(childId: string, parsed: ParsedChildExport): Promise<void> {
  const recentAnswers = parsed.recentAnswers.map((entry) => ({ ...entry, childId }));
  const monthlyScores = parsed.monthlyScores.map((score) => ({ ...score, childId }));
  return restoreProgress(childId, recentAnswers, monthlyScores);
}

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

  const resolveSubjectId = await resolveSubjectIdFromIndex();
  const result = parseChildExport(raw, resolveSubjectId);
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
  await restoreParsedProgress(result.data.profile.id, result.data);
  return { status: "imported", childId: result.data.profile.id };
}

/** Resolves an import conflict by writing the parsed data as a brand-new profile (fresh id), leaving the existing profile with the colliding id untouched. */
export async function importAsNewProfile(parsed: ParsedChildExport): Promise<string> {
  const newId = crypto.randomUUID();
  upsertChildProfile(window.localStorage, { ...parsed.profile, id: newId });
  await restoreParsedProgress(newId, parsed);
  return newId;
}

/** Resolves an import conflict by overwriting the existing profile that shares the parsed data's id. */
export async function importReplacingExisting(parsed: ParsedChildExport): Promise<string> {
  upsertChildProfile(window.localStorage, parsed.profile);
  await restoreParsedProgress(parsed.profile.id, parsed);
  return parsed.profile.id;
}
