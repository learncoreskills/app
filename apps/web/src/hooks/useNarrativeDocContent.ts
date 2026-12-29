import { useEffect, useState } from "react";

import { fetchNarrativeDocContent, type NarrativeDocContentState } from "../content/loadNarrativeDocs.js";

/**
 * Fetches one doc's markdown body on demand (contracts/content-index-contract.md §3: a per-entry
 * fetch failure is scoped to this one doc, never the index). Re-fetches when `contentUrl` changes
 * (navigating from one doc's detail view directly to another's). Mirrors useBlogPostContent.
 */
export function useNarrativeDocContent(contentUrl: string): NarrativeDocContentState {
  const [state, setState] = useState<NarrativeDocContentState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    void fetchNarrativeDocContent(contentUrl).then((result) => {
      if (!cancelled) setState(result);
    });
    return () => {
      cancelled = true;
    };
  }, [contentUrl]);

  return state;
}
