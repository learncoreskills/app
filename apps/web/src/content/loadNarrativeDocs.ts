import { isContentIndex, type ContentIndex } from "./contentIndex.js";
import type { DocumentationEntry } from "./types.js";

/** State of the one-time docs ContentIndex fetch (contracts/content-index-contract.md §3, same
 *  loading/unavailable pattern as loadBlog.ts's BlogIndexState): `not-yet-fetched` before the
 *  fetch starts, `loading` while in flight, `loaded` on success (zero entries is valid, not an
 *  error), `unavailable` if the fetch itself failed (network error, non-2xx, malformed JSON) — the
 *  docs area reports itself unavailable, but the framework shell around it still renders. */
export type NarrativeDocsIndexState =
  | { status: "not-yet-fetched" }
  | { status: "loading" }
  | { status: "loaded"; entries: DocumentationEntry[] }
  | { status: "unavailable" };

/** `entry.id`'s category prefix (`product-`/`architecture-`, per specs/scripts/buildDocsIndex.ts's
 *  idFromFilename) tells us which `DocumentationEntry["category"]` this docs ContentEntry is —
 *  contracts/content-index-contract.md §1 doesn't carry a category field of its own, since it's
 *  shared with blog (which has no notion of category). */
function categoryFromId(id: string): DocumentationEntry["category"] {
  return id.startsWith("architecture-") ? "architecture" : "product";
}

/** `/docs/index.json`'s ContentEntry -> DocumentationEntry, minus `content` (fetched separately,
 *  on demand, per contracts/content-index-contract.md §3's per-entry detail-view fetch — same
 *  shape as loadBlog.ts's toBlogPost). `content` starts empty; DocPage.tsx gates on a loaded
 *  NarrativeDocContentState before rendering it, exactly as BlogPostPage.tsx does. `status`
 *  (DocStatus) is never assigned — only `loadSpecs.ts`'s "spec" category entries carry one. */
function toDocumentationEntry(entry: ContentIndex["entries"][number]): DocumentationEntry {
  return {
    id: entry.id,
    title: entry.title,
    category: categoryFromId(entry.id),
    contentUrl: entry.contentUrl,
    content: "",
  };
}

/**
 * Fetches /docs/index.json — called once by useNarrativeDocsIndex on mount, non-blocking (same
 * pattern as fetchBlogIndex/fetchSubjectsIndex). Never throws — a fetch failure or malformed
 * payload resolves to the `unavailable` state instead (contracts/content-index-contract.md §3).
 *
 * `baseUrl` defaults to "" (a same-origin relative fetch, correct in the browser). The build-time
 * prerender script (prerenderEntry.ts) runs under plain Node, which has no notion of "same
 * origin" the way a browser tab does, so it passes the deployed site's absolute origin
 * (https://learncoreskills.com) to fetch docs' just-published index instead — mirrors
 * ensureBlogPostsLoaded's own baseUrl parameter.
 */
export async function fetchNarrativeDocsIndex(baseUrl = ""): Promise<NarrativeDocsIndexState> {
  try {
    const response = await fetch(`${baseUrl}/docs/index.json`);
    if (!response.ok) {
      return { status: "unavailable" };
    }
    const payload: unknown = await response.json();
    if (!isContentIndex(payload)) {
      return { status: "unavailable" };
    }
    return { status: "loaded", entries: payload.entries.map(toDocumentationEntry) };
  } catch {
    return { status: "unavailable" };
  }
}

/** State of a single doc's on-demand content fetch (contracts/content-index-contract.md §3: a
 *  per-entry `contentUrl` fetch failure is scoped to that one entry — the index itself is
 *  unaffected). `contentUrl` is relative to `/docs/` (buildDocsIndex.ts emits e.g.
 *  "product-vision.md"), matching where index.json itself is served from. */
export type NarrativeDocContentState =
  | { status: "loading" }
  | { status: "loaded"; content: string }
  | { status: "unavailable" };

export async function fetchNarrativeDocContent(
  contentUrl: string,
  baseUrl = "",
): Promise<NarrativeDocContentState> {
  try {
    const response = await fetch(`${baseUrl}/docs/${contentUrl}`);
    if (!response.ok) {
      return { status: "unavailable" };
    }
    return { status: "loaded", content: await response.text() };
  } catch {
    return { status: "unavailable" };
  }
}

/** Prerender-only (prerenderEntry.ts): unlike the browser (which fetches each doc's body lazily,
 *  on demand, via useNarrativeDocContent — DocPage.tsx), seo/pageMetadata.ts's "doc" case needs
 *  every product/architecture entry's real `content` synchronously (to derive its meta
 *  description via extractSummary), so the prerender script fetches each one's contentUrl eagerly
 *  and fills it in, mutating the entries in place — mirrors loadMathExercisesForPrerender.ts's
 *  "fetch everything up front for the build, unlike the browser's lazy per-visit fetch" shape.
 *  A per-entry fetch failure leaves that entry's `content` empty (its description then falls back
 *  to fallbackDescription, same "unavailable, don't crash the build" contract as elsewhere), never
 *  throwing out of this function. Entries without a `contentUrl` ("spec" entries, still build-time
 *  inlined) are left untouched. */
export async function fillNarrativeDocContentsForPrerender(
  entries: DocumentationEntry[],
  baseUrl: string,
): Promise<void> {
  await Promise.all(
    entries.map(async (entry) => {
      if (entry.contentUrl === undefined) return;
      const result = await fetchNarrativeDocContent(entry.contentUrl, baseUrl);
      if (result.status === "loaded") {
        entry.content = result.content;
      }
    }),
  );
}
