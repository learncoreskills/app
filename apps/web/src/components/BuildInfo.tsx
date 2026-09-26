import type { SubjectManifest } from "@learncoreskills/subject-contract";

import { getLoadedSubjectManifest } from "../domain/session/subjectLoader.js";
import { formatBuildDate } from "./formatBuildDate.js";

export interface BuildInfoProps {
  /** The subject this page has loaded, if any. Omit on pages with no subject context
   *  (docs/marketing) — BuildInfo will render only the shell build line. */
  subjectId?: string;
}

/** Small build-date footer, shared by the practice-app shell and the docs/blog shell.
 *  042-module-version-footer: when `subjectId` is provided and that subject's module has
 *  finished loading, also shows a second line with the module's own display name and build
 *  date (contracts/subject-load-state-contract.md's BuildInfoProps). */
export function BuildInfo({ subjectId }: BuildInfoProps = {}) {
  const manifest = subjectId === undefined ? undefined : getLoadedSubjectManifest(subjectId);
  const moduleLine = manifest === undefined ? undefined : formatModuleLine(manifest);

  return (
    <footer className="build-info">
      Build {__BUILD_DATE__}
      {moduleLine !== undefined && <div className="build-info-module">{moduleLine}</div>}
    </footer>
  );
}

/** `module: {displayName} {builtAt}  build: {builtAt}`, or `module: {displayName}` (no date, no
 *  `build:` segment) when `builtAt` is missing/unparseable — spec.md's Edge Cases fallback. */
function formatModuleLine(manifest: SubjectManifest): string {
  const formatted = formatBuildDate(manifest.builtAt);
  return formatted === undefined
    ? `module: ${manifest.displayName}`
    : `module: ${manifest.displayName} ${formatted}  build: ${formatted}`;
}
