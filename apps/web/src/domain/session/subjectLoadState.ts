/**
 * Per-subject runtime state, scoped to one subject the visitor has navigated into
 * (`/subjects/:subjectId` — data-model.md SubjectLoadState).
 *
 * - `loading`: manifest and/or bundle fetch in flight. Shown immediately, no delay (FR-002a).
 * - `ready`: manifest fetched, contractVersion compatible, bundle import()-ed and registered.
 * - `unavailable`: manifest missing/fetch failed, bundle fetch/execution failed, contractVersion
 *   incompatible, subjectId mismatch, or the fetch timeout elapsed (FR-009). Terminal — no silent
 *   fallback to stale/other-subject content.
 *
 * Transition rules: `loading` -> `ready` or `loading` -> `unavailable` are the only transitions;
 * there is no path back to `loading` without a fresh navigation (re-entering the route resets
 * state).
 */
export type SubjectLoadState = "loading" | "ready" | "unavailable";
