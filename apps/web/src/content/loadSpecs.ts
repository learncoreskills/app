import { deriveSpecStatus } from "./deriveSpecStatus.js";
import { extractTitle } from "./extractTitle.js";
import type { DocumentationEntry } from "./types.js";

const specModules = import.meta.glob("../../../../../specs/specs/*/spec.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const tasksModules = import.meta.glob("../../../../../specs/specs/*/tasks.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** The spec folder name is the path segment immediately before "spec.md". */
function folderNameFromSpecPath(path: string): string {
  const segments = path.split("/");
  return segments[segments.length - 2] ?? path;
}

function tasksContentFor(id: string): string | null {
  const entry = Object.entries(tasksModules).find(
    ([path]) => folderNameFromSpecPath(path.replace(/tasks\.md$/, "spec.md")) === id,
  );
  return entry?.[1] ?? null;
}

export function loadSpecs(): DocumentationEntry[] {
  return Object.entries(specModules).map(([path, content]) => {
    const id = folderNameFromSpecPath(path);
    return {
      id,
      title: extractTitle(content, id),
      category: "spec" as const,
      status: deriveSpecStatus(tasksContentFor(id)),
      content,
    };
  });
}
