export type { BlogPost, DocStatus, DocumentationEntry } from "./types.js";
export { deriveSpecStatus } from "./deriveSpecStatus.js";

import { fetchBlogIndex } from "./loadBlog.js";
import { fetchNarrativeDocsIndex, fillNarrativeDocContentsForPrerender } from "./loadNarrativeDocs.js";
import { loadSpecs } from "./loadSpecs.js";
import type { BlogPost, DocumentationEntry } from "./types.js";

/** Whether the shared fetch behind `blogPosts`/`narrativeDocs` succeeded — an empty array is
 *  ambiguous on its own (zero entries is a valid `loaded` state, per contracts/
 *  content-index-contract.md §1, indistinguishable by length alone from `unavailable`), so callers
 *  needing to tell the two apart (useBlogIndex/useNarrativeDocsIndex) read this instead of
 *  `.length`. */
export type BlogPostsLoadStatus = "loaded" | "unavailable";
export type NarrativeDocsLoadStatus = "loaded" | "unavailable";

/** "spec" category entries (each feature folder's spec.md under specs/specs/) stay build-time
 *  inlined, unchanged by this feature — only "product"/"architecture" entries
 *  (loadNarrativeDocs.ts) moved to runtime fetch (US4). */
const specEntries = loadSpecs();

/**
 * Populated in place (029-independent-deployment US4, mirrors `blogPosts`/`ensureBlogPostsLoaded`
 * above): loadNarrativeDocs.ts no longer inlines product/architecture docs at framework build
 * time — they're fetched at runtime from `/docs/index.json`, per contracts/
 * content-index-contract.md. This array starts as just the (still build-time) spec entries and
 * every module that imports it (DocsIndex/DocPage, seo/routes.ts, seo/pageMetadata.ts) keeps the
 * same reference for its lifetime, so `ensureNarrativeDocsLoaded` appends to it in place rather
 * than reassigning the binding — same rationale as `blogPosts` (pageMetadataFor is a pure sync
 * function, per contracts/page-metadata.contract.md §7).
 */
export const documentationEntries: DocumentationEntry[] = [...specEntries];

let narrativeDocsLoadPromise: Promise<NarrativeDocsLoadStatus> | undefined;

/** Idempotent: concurrent/repeat calls share one in-flight fetch and resolve once the
 *  product/architecture entries are appended to `documentationEntries` (or left absent, on
 *  failure). Safe to call from both the browser and Node (prerender). Resolves to whether the
 *  fetch actually succeeded — see `NarrativeDocsLoadStatus`. `baseUrl` is forwarded to
 *  `fetchNarrativeDocsIndex` — the browser's default (relative, same-origin) works for
 *  `useNarrativeDocsIndex`; the prerender script passes the deployed site's absolute origin
 *  instead, mirroring `ensureBlogPostsLoaded`. */
export function ensureNarrativeDocsLoaded(baseUrl?: string): Promise<NarrativeDocsLoadStatus> {
  if (narrativeDocsLoadPromise === undefined) {
    narrativeDocsLoadPromise = fetchNarrativeDocsIndex(baseUrl).then((result) => {
      if (result.status === "loaded") {
        documentationEntries.splice(0, documentationEntries.length, ...specEntries, ...result.entries);
        return "loaded";
      }
      return "unavailable";
    });
  }
  return narrativeDocsLoadPromise;
}

/** Prerender-only (prerenderEntry.ts): awaits `ensureNarrativeDocsLoaded`, then eagerly fills in
 *  every product/architecture entry's `content` (see fillNarrativeDocContentsForPrerender's own
 *  doc comment for why the build needs this and the browser doesn't). No-op if the index fetch
 *  itself failed (`documentationEntries` then holds only the always-inlined spec entries, none of
 *  which have a `contentUrl` to fetch). */
export async function ensureNarrativeDocsLoadedForPrerender(baseUrl: string): Promise<NarrativeDocsLoadStatus> {
  const status = await ensureNarrativeDocsLoaded(baseUrl);
  await fillNarrativeDocContentsForPrerender(documentationEntries, baseUrl);
  return status;
}

/** Test-only: clears the cached fetch and resets `documentationEntries` to just the spec entries
 *  between test cases/files, so a `vi.stubGlobal("fetch", ...)` in one test doesn't leak its
 *  result into the next (mirrors `resetBlogPostsForTests`). */
export function resetNarrativeDocsForTests(): void {
  narrativeDocsLoadPromise = undefined;
  documentationEntries.splice(0, documentationEntries.length, ...specEntries);
}

/**
 * Populated in place (029-independent-deployment, Decision 6): `loadBlog.ts` no longer inlines
 * blog content at framework build time — it's fetched at runtime from `/blog/index.json`, per
 * contracts/content-index-contract.md. This array starts empty and every module that imports it
 * (seo/routes.ts, seo/sitemap.ts, seo/pageMetadata.ts) keeps the same reference for its lifetime,
 * so `ensureBlogPostsLoaded` mutates it in place rather than reassigning the binding — a plain
 * `export const blogPosts = await loadBlog()` is not an option since none of those modules' own
 * exports are async (contracts/page-metadata.contract.md §7: pageMetadataFor is a pure sync
 * function).
 *
 * Two callers populate it, matching content-index-contract.md §3's loading/unavailable pattern:
 * - the browser: `useBlogIndex()` calls `ensureBlogPostsLoaded()` once on the app shell's mount
 *   and re-renders `BlogIndex`/`BlogPostPage` off its own returned `BlogIndexState`, independent
 *   of this array (FR-002-style non-blocking shell render — the array is a convenience for the
 *   *other*, synchronous consumers below, not how the blog UI itself gets its loading state).
 * - the build-time prerender script (prerenderEntry.ts): awaits `ensureBlogPostsLoaded()` before
 *   calling `allRoutes()`, so `seo/routes.ts`'s `blogRoutes()` and `seo/sitemap.ts`/
 *   `seo/pageMetadata.ts`'s per-post lookups see real data instead of an empty array — a fetch
 *   failure there resolves to an empty array (no sitemap/SEO entries for blog posts that build),
 *   consistent with "unavailable, don't crash the build" rather than failing the whole deploy.
 */
export const blogPosts: BlogPost[] = [];

let blogLoadPromise: Promise<BlogPostsLoadStatus> | undefined;

/** Idempotent: concurrent/repeat calls share one in-flight fetch and resolve once `blogPosts` is
 *  populated (or left empty, on failure). Safe to call from both the browser and Node (prerender).
 *  Resolves to whether the fetch actually succeeded — see `BlogPostsLoadStatus`. `baseUrl` is
 *  forwarded to `fetchBlogIndex` — the browser's default (relative, same-origin) works for
 *  `useBlogIndex`; the prerender script passes the deployed site's absolute origin instead, since
 *  Node's `fetch` has no "same origin" to resolve a relative URL against. */
export function ensureBlogPostsLoaded(baseUrl?: string): Promise<BlogPostsLoadStatus> {
  if (blogLoadPromise === undefined) {
    blogLoadPromise = fetchBlogIndex(baseUrl).then((result) => {
      if (result.status === "loaded") {
        blogPosts.splice(0, blogPosts.length, ...result.posts);
        return "loaded";
      }
      return "unavailable";
    });
  }
  return blogLoadPromise;
}

/** Test-only: clears the cached fetch and the shared `blogPosts` array between test cases/files,
 *  so a `vi.stubGlobal("fetch", ...)` in one test doesn't leak its result into the next (mirrors
 *  subjectLoader.ts's `resetSubjectLoaderForTests`). */
export function resetBlogPostsForTests(): void {
  blogLoadPromise = undefined;
  blogPosts.splice(0, blogPosts.length);
}
