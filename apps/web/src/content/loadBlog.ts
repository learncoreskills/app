import { isContentIndex, type ContentIndex } from "./contentIndex.js";
import type { BlogPost } from "./types.js";

/** State of the one-time blog ContentIndex fetch (contracts/content-index-contract.md §3, same
 *  loading/unavailable pattern as subjectsIndex.ts's SubjectsIndexState): `not-yet-fetched` before
 *  the fetch starts, `loading` while in flight, `loaded` on success (zero posts is valid, not an
 *  error), `unavailable` if the fetch itself failed (network error, non-2xx, malformed JSON) — the
 *  blog area reports itself unavailable, but the framework shell around it still renders. */
export type BlogIndexState =
  | { status: "not-yet-fetched" }
  | { status: "loading" }
  | { status: "loaded"; posts: BlogPost[] }
  | { status: "unavailable" };

/** `/blog/index.json`'s ContentEntry -> BlogPost, minus `content` (fetched separately, on demand,
 *  per contracts/content-index-contract.md §3's per-entry detail-view fetch). `content` starts
 *  empty and is filled in by `fetchBlogPostContent` once a visitor opens that post's detail view —
 *  `BlogPost.content` stays a required string (no framework-wide type change) but is only ever
 *  read after that fetch resolves (BlogPostPage.tsx gates on it). */
function toBlogPost(entry: ContentIndex["entries"][number]): BlogPost {
  return {
    id: entry.id,
    date: entry.date ?? "",
    title: entry.title,
    summary: entry.summary ?? "",
    contentUrl: entry.contentUrl,
    content: "",
  };
}

/** contracts/content-index-contract.md §2: the framework MUST sort by `date` descending itself —
 *  no ordering guarantee is part of the publish-time index. */
function sortNewestFirst(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Fetches /blog/index.json — called once by useBlogIndex on mount, non-blocking (same pattern as
 * fetchSubjectsIndex). Never throws; a fetch failure or malformed payload resolves to the
 * `unavailable` state instead (contracts/content-index-contract.md §3).
 *
 * `baseUrl` defaults to "" (a same-origin relative fetch, correct in the browser). The build-time
 * prerender script (prerenderEntry.ts) runs under plain Node, which has no notion of "same
 * origin" the way a browser tab does, so it passes the deployed site's absolute origin
 * (https://learncoreskills.com) to fetch blog's just-published index instead.
 */
export async function fetchBlogIndex(baseUrl = ""): Promise<BlogIndexState> {
  try {
    const response = await fetch(`${baseUrl}/blog/index.json`);
    if (!response.ok) {
      return { status: "unavailable" };
    }
    const payload: unknown = await response.json();
    if (!isContentIndex(payload)) {
      return { status: "unavailable" };
    }
    return { status: "loaded", posts: sortNewestFirst(payload.entries.map(toBlogPost)) };
  } catch {
    return { status: "unavailable" };
  }
}

/** State of a single post's on-demand content fetch (contracts/content-index-contract.md §3: a
 *  per-entry `contentUrl` fetch failure is scoped to that one entry — the listing itself is
 *  unaffected). `contentUrl` is relative to `/blog/` (buildIndex.ts emits e.g. "some-post.md"),
 *  matching where index.json itself is served from. */
export type BlogPostContentState =
  | { status: "loading" }
  | { status: "loaded"; content: string }
  | { status: "unavailable" };

export async function fetchBlogPostContent(contentUrl: string): Promise<BlogPostContentState> {
  try {
    const response = await fetch(`/blog/${contentUrl}`);
    if (!response.ok) {
      return { status: "unavailable" };
    }
    return { status: "loaded", content: await response.text() };
  } catch {
    return { status: "unavailable" };
  }
}
