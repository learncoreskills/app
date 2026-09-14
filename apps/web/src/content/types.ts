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
  content: string;
}
