import type { SubjectSea } from "./sea.js";

/** Published at distrib/subjects/<subjectId>/manifest.json by a subject's own deploy workflow. */
export interface SubjectManifest {
  /** Stable id; matches the /subjects/:subjectId URL segment. */
  subjectId: string;
  /** Semver of @learncoreskills/subject-contract this subject was built against. */
  contractVersion: string;
  /** Root-relative or absolute URL of this subject's whole JS bundle, every activity included. */
  entryUrl: string;
  /** The same subject without the activities' code, which it loads on demand (`SubjectModule.prepare`). The app
   *  prefers it; an app that does not know it uses `entryUrl`. */
  coreUrl?: string;
  /** The subject's folder under `/subjects/` and its part of the address, when it differs from `subjectId`. */
  folder?: string;
  /** The subject as a sea of islands; without it the subject stays in the mist on the main page. */
  sea?: SubjectSea;
  /** User-facing label, e.g. "Mathematics". */
  displayName: string;
  /** Every Competency.id this subject may register — summary only, lets the framework list the
   *  subject before fetching its bundle. */
  competencyIds: string[];
  /** ISO date this manifest was published; diagnostic only. */
  builtAt: string;
}
