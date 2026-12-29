import { deriveSpecStatus } from "./deriveSpecStatus.js";
import { extractTitle } from "./extractTitle.js";
import type { DocumentationEntry } from "./types.js";

/** Implemented domains: one self-sufficient spec per domain, always "shipped". */
const domainModules = import.meta.glob("../../../../../specs/specs/domain/*/spec.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** In-progress spec-kit features; status comes from their tasks.md. */
const featureModules = import.meta.glob("../../../../../specs/specs/feature/*/spec.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const tasksModules = import.meta.glob("../../../../../specs/specs/feature/*/tasks.md", {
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
  const domains = Object.entries(domainModules).map(([path, content]) => {
    const id = folderNameFromSpecPath(path);
    return {
      id,
      title: extractTitle(content, id),
      category: "spec" as const,
      status: "shipped" as const,
      content,
    };
  });
  const features = Object.entries(featureModules).map(([path, content]) => {
    const id = folderNameFromSpecPath(path);
    return {
      id,
      title: extractTitle(content, id),
      category: "spec" as const,
      status: deriveSpecStatus(tasksContentFor(id)),
      content,
    };
  });
  return [...domains, ...features];
}
