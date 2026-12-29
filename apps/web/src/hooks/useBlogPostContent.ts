import { useEffect, useState } from "react";

import { fetchBlogPostContent, type BlogPostContentState } from "../content/loadBlog.js";

/**
 * Fetches one post's markdown body on demand (contracts/content-index-contract.md §3: a per-entry
 * fetch failure is scoped to this one post, never the listing). Re-fetches when `contentUrl`
 * changes (navigating from one post's detail view directly to another's).
 */
export function useBlogPostContent(contentUrl: string): BlogPostContentState {
  const [state, setState] = useState<BlogPostContentState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    void fetchBlogPostContent(contentUrl).then((result) => {
      if (!cancelled) setState(result);
    });
    return () => {
      cancelled = true;
    };
  }, [contentUrl]);

  return state;
}
