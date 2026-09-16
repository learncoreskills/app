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
