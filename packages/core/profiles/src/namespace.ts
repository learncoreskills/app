/**
 * Derives the storage key a given child's data (e.g. their mastery-signal log) should be stored
 * under — the isolation mechanism behind "each child's progress remains fully separate". Pure
 * string function; this package does not itself read/write data under the returned key.
 */
export function childStorageKey(childId: string, key: string): string {
  return `learncoreskills.child.${childId}.${key}`;
}
