export type { BlogPost, DocStatus, DocumentationEntry } from "./types.js";
export { deriveSpecStatus } from "./deriveSpecStatus.js";
export { blogPosts, ensureBlogPostsLoaded, resetBlogPostsForTests } from "./blogStore.js";
export type { BlogPostsLoadStatus } from "./blogStore.js";

import { fetchNarrativeDocsIndex, fillNarrativeDocContentsForPrerender } from "./loadNarrativeDocs.js";
import { loadSpecs } from "./loadSpecs.js";
import type { DocumentationEntry } from "./types.js";

/** Whether the shared fetch behind `blogPosts`/`narrativeDocs` succeeded — an empty array is
 *  ambiguous on its own (zero entries is a valid `loaded` state, per contracts/
 *  content-index-contract.md §1, indistinguishable by length alone from `unavailable`), so callers
 *  needing to tell the two apart (useBlogIndex/useNarrativeDocsIndex) read this instead of
 *  `.length`. */
export type NarrativeDocsLoadStatus = "loaded" | "unavailable";

/** "spec" category entries (each domain's spec.md under specs/specs/domain and each in-progress feature's under specs/specs/feature/) stay build-time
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
