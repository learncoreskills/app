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
  content: string;
}
