interface ParsedVersion {
  major: number;
  minor: number;
  patch: number;
}

/** Parses a plain `MAJOR.MINOR.PATCH` semver core (no prerelease/build metadata — this contract's
 *  own versioning policy, contracts/subject-contract.md §4, never needs those). Returns null for
 *  anything else, including empty/malformed strings. */
function parseVersion(version: string): ParsedVersion | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version.trim());
  if (match === null) return null;
  const [, majorStr, minorStr, patchStr] = match;
  return {
    major: Number(majorStr),
    minor: Number(minorStr),
    patch: Number(patchStr),
  };
}

/**
 * Checks whether a subject built against `subjectContractVersion` is compatible with a framework
 * that accepts `frameworkAcceptsRange` (its own @learncoreskills/subject-contract version),
 * per contracts/subject-contract.md §3-4: same major required, and the framework's minor/patch
 * MUST be >= the subject's within that major. An unparseable version on either side is
 * incompatible (returns false), per §3's failure-behavior note.
 */
export function isCompatible(subjectContractVersion: string, frameworkAcceptsRange: string): boolean {
  const subject = parseVersion(subjectContractVersion);
  const framework = parseVersion(frameworkAcceptsRange);
  if (subject === null || framework === null) return false;

  if (subject.major !== framework.major) return false;
  if (framework.minor !== subject.minor) return framework.minor > subject.minor;
  return framework.patch >= subject.patch;
}
