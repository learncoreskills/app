import { getActiveChildId } from "@learncoreskills/profiles";
import { migrateFromLocalStorageIfNeeded } from "@learncoreskills/progress-store";

import { fetchSubjectsIndex } from "../domain/session/subjectsIndex.js";
import { hydrateProgress } from "./progressCache.js";

/**
 * Builds the `competencyId -> subjectId` map `progress-store`'s migration needs but cannot derive
 * itself (data-model.md "Design note: subjectId is denormalized") — the subjects index summary
 * already carries `competencyIds` per subject (`/subjects/index.json`), so this needs only the
 * lightweight index fetch, not a full subject module load.
 */
function resolverFromIndex(competencyIds: Map<string, string>): (competencyId: string) => string | undefined {
  return (competencyId) => competencyIds.get(competencyId);
}

/**
 * Runs the one-time localStorage carry-over (FR-009/FR-010) once the subjects index has resolved,
 * so legacy signals can be mapped to a subjectId instead of being skipped for a timing reason. Does
 * not block the app shell's first render (FR-002: subject data loads in the background) — callers
 * fire this once at startup and let it resolve on its own.
 */
export async function runProgressMigration(): Promise<void> {
  const indexState = await fetchSubjectsIndex();

  const competencyToSubject = new Map<string, string>();
  if (indexState.status === "loaded") {
    for (const subject of indexState.index.subjects) {
      for (const competencyId of subject.competencyIds) {
        competencyToSubject.set(competencyId, subject.subjectId);
      }
    }
  }

  await migrateFromLocalStorageIfNeeded(resolverFromIndex(competencyToSubject));
  // Migration first, then hydrate: the active child's snapshot was hydrated at startup possibly
  // before the legacy log landed in IndexedDB, so refresh it now (063 US2).
  const activeChildId = getActiveChildId(window.localStorage);
  if (activeChildId !== null) await hydrateProgress(activeChildId);
}
