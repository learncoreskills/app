export type DocStatus = "shipped" | "in-progress" | "planned";

export interface DocumentationEntry {
  id: string;
  title: string;
  category: "spec" | "product" | "architecture";
  /** Only meaningful for category "spec" — undefined for "product"/"architecture". */
  status?: DocStatus;
  /** Relative to /docs/ (e.g. "product-vision.md") — fetched on demand for the detail view
   *  (029-independent-deployment US4, contracts/content-index-contract.md §3). Only present for
   *  "product"/"architecture" entries (loadNarrativeDocs.ts); "spec" entries (loadSpecs.ts) stay
   *  build-time inlined and have no contentUrl. */
  contentUrl?: string;
  /** The doc's full markdown body. For "product"/"architecture" entries, empty until the detail
   *  view fetches `contentUrl` — callers reading `content` for those categories MUST first check
   *  a loaded NarrativeDocContentState (loadNarrativeDocs.ts). "spec" entries are always populated
   *  eagerly (loadSpecs.ts, unchanged by this feature). */
  content: string;
}

export type BlogKind = "article" | "news";

export interface BlogPost {
  id: string;
  /** 058-adsense-compliance: shared by true counterparts (same slug, different language). */
  slug: string;
  /** Language the post is written in; a post is only served under `/<lang>/blog/<id>` for its own. */
  lang: "en" | "fr";
  /** `article` = parent/teacher guidance (ad-eligible); `news` = project diary (never ad-eligible). */
  kind: BlogKind;
  /** Grade band shown on article pages, e.g. "G1–G3". */
  grade?: string;
  topics: string[];
  /** Readable-word count computed at publish time (blog/scripts/readableWords.ts). */
  words: number;
  reviewed: boolean;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  /** First paragraph after the title, for the paginated index list. */
  summary: string;
  /** Relative to /blog/ (e.g. "some-post.md") — fetched on demand for the detail view
   *  (029-independent-deployment, contracts/content-index-contract.md §3). */
  contentUrl: string;
  /** The post's full markdown body. Empty until the detail view fetches `contentUrl` — callers
   *  reading `content` MUST first check a loaded BlogPostContentState (loadBlog.ts). */
  content: string;
}
