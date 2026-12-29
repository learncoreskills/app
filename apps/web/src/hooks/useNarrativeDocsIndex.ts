import { useEffect, useState } from "react";

import { documentationEntries, ensureNarrativeDocsLoaded } from "../content/index.js";
import type { NarrativeDocsIndexState } from "../content/loadNarrativeDocs.js";

/**
 * Fetches /docs/index.json once on mount, non-blocking (same pattern as useBlogIndex /
 * contracts/content-index-contract.md §3) — the caller renders immediately regardless of this
 * state, and re-renders once the fetch resolves to `loaded` or `unavailable`. Shares its fetch
 * with `content/index.ts`'s `documentationEntries` (via `ensureNarrativeDocsLoaded`, idempotent)
 * rather than fetching a second time. On `loaded`, returns the full `documentationEntries` array
 * (spec entries + fetched product/architecture entries), matching DocsIndex/DocPage's existing
 * expectation of one combined list.
 */
export function useNarrativeDocsIndex(): NarrativeDocsIndexState {
  const [state, setState] = useState<NarrativeDocsIndexState>({ status: "not-yet-fetched" });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    void ensureNarrativeDocsLoaded().then((status) => {
      if (cancelled) return;
      setState(
        status === "loaded"
          ? { status: "loaded", entries: documentationEntries }
          : { status: "unavailable" },
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
