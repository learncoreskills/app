/** Published at distrib/subjects/<subjectId>/manifest.json by a subject's own deploy workflow. */
export interface SubjectManifest {
  /** Stable id; matches the /subjects/:subjectId URL segment. */
  subjectId: string;
  /** Semver of @learncoreskills/subject-contract this subject was built against. */
  contractVersion: string;
  /** Root-relative or absolute URL of this subject's federated JS bundle. */
  entryUrl: string;
  /** User-facing label, e.g. "Mathematics". */
  displayName: string;
  /** Every Competency.id this subject may register — summary only, lets the framework list the
   *  subject before fetching its bundle. */
  competencyIds: string[];
  /** ISO date this manifest was published; diagnostic only. */
  builtAt: string;
}
