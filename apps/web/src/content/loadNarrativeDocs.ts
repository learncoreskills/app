import { extractTitle } from "./extractTitle.js";
import type { DocumentationEntry } from "./types.js";

const productModules = import.meta.glob("../../../../../specs/docs/product/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

// Two explicit patterns rather than a single "**" glob, so the top-level ARCHITECTURE.md and the
// decisions/*.md files are both unambiguously included regardless of globstar edge-case behavior.
const architectureTopLevelModules = import.meta.glob(
  "../../../../../specs/docs/architecture/*.md",
  {
    query: "?raw",
    import: "default",
    eager: true,
  },
) as Record<string, string>;

const architectureDecisionModules = import.meta.glob(
  "../../../../../specs/docs/architecture/decisions/*.md",
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

function idFromPath(path: string, category: "product" | "architecture"): string {
  const filename = path.split("/").pop() ?? path;
  const withoutExtension = filename.replace(/\.md$/, "");
  return `${category}-${withoutExtension.toLowerCase()}`;
}

function toEntries(
  modules: Record<string, string>,
  category: "product" | "architecture",
): DocumentationEntry[] {
  return Object.entries(modules).map(([path, content]) => {
    const id = idFromPath(path, category);
    return { id, title: extractTitle(content, id), category, content };
  });
}

export function loadNarrativeDocs(): DocumentationEntry[] {
  return [
    ...toEntries(productModules, "product"),
    ...toEntries(architectureTopLevelModules, "architecture"),
    ...toEntries(architectureDecisionModules, "architecture"),
  ];
}
