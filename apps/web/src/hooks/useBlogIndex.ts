import { useEffect, useState } from "react";

import { blogPosts, ensureBlogPostsLoaded } from "../content/blogStore.js";
import type { BlogIndexState } from "../content/loadBlog.js";

/**
 * Fetches /blog/index.json once on mount, non-blocking (same pattern as useSubjectsIndex /
 * contracts/content-index-contract.md §3) — the caller renders immediately regardless of this
 * state, and re-renders once the fetch resolves to `loaded` or `unavailable`. Shares its fetch
 * with `content/index.ts`'s `blogPosts` (via `ensureBlogPostsLoaded`, idempotent) rather than
 * fetching a second time.
 */
export function useBlogIndex(): BlogIndexState {
  const [state, setState] = useState<BlogIndexState>({ status: "not-yet-fetched" });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    void ensureBlogPostsLoaded().then((status) => {
      if (cancelled) return;
      setState(status === "loaded" ? { status: "loaded", posts: blogPosts } : { status: "unavailable" });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
