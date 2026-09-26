/** Parses an ISO date string (e.g. a `SubjectManifest.builtAt`) and formats it as `YYYYMMDD`,
 *  matching the shell's own `__BUILD_DATE__` format (vite.config.ts's `define`) — so the shell
 *  and module build-date lines in BuildInfo read consistently. Returns `undefined` if `isoDate`
 *  is missing/empty or does not parse to a valid date (spec.md Edge Cases: no garbled date
 *  string), letting the caller fall back rather than render a broken value. */
export function formatBuildDate(isoDate: string): string | undefined {
  if (!isoDate) return undefined;

  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return undefined;

  return parsed.toISOString().slice(0, 10).replace(/-/g, "");
}
