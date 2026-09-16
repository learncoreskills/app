/** Summary fields only — enough to list a subject before fetching its own full manifest/bundle
 *  (contracts/subject-contract.md §1, data-model.md SubjectsIndex). */
export interface SubjectManifestSummary {
  subjectId: string;
  displayName: string;
  competencyIds: string[];
}

/** Published at distrib/subjects/index.json, fetched once by the framework shell on startup
 *  (non-blocking — FR-002) to know what subjects to offer. Zero entries is valid and expected
 *  (User Story 1: "no subjects available" is not an error). */
export interface SubjectsIndex {
  subjects: SubjectManifestSummary[];
  generatedAt: string;
}

/** State of the one-time SubjectsIndex fetch (data-model.md): `not-yet-fetched` before the fetch
 *  starts, `loading` while in flight, `loaded` on success (zero or more subjects — zero is valid,
 *  not an error), `unavailable` if the fetch itself failed (network error, non-2xx, malformed
 *  JSON) — the subjects area reports itself unavailable, but the framework shell around it still
 *  renders (Edge Case: the shell never hard-fails merely because subject data is unavailable). */
export type SubjectsIndexState =
  | { status: "not-yet-fetched" }
  | { status: "loading" }
  | { status: "loaded"; index: SubjectsIndex }
  | { status: "unavailable" };

/**
 * Fetches /subjects/index.json — called once by the framework shell at startup, non-blocking
 * (FR-002): the caller does not await this before rendering. Never throws; a fetch failure
 * resolves to the `unavailable` state instead (contracts/content-index-contract.md §3's
 * loading/unavailable pattern, shared by subjects/blog/docs).
 */
export async function fetchSubjectsIndex(): Promise<SubjectsIndexState> {
  try {
    const response = await fetch("/subjects/index.json");
    if (!response.ok) {
      return { status: "unavailable" };
    }
    const index = (await response.json()) as SubjectsIndex;
    return { status: "loaded", index };
  } catch {
    return { status: "unavailable" };
  }
}
