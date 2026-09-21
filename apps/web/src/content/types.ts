export type DocStatus = "shipped" | "in-progress" | "planned";

export interface DocumentationEntry {
  id: string;
  title: string;
  category: "spec" | "product" | "architecture";
  /** Only meaningful for category "spec" — undefined for "product"/"architecture". */
  status?: DocStatus;
  content: string;
}

export interface BlogPost {
  id: string;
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
