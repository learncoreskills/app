import type { DocStatus } from "./types.js";

/**
 * A spec's tasks.md completion, not its own (unmaintained) **Status** line, decides its badge —
 * see 010-docs-and-blog/research.md Decision 2.
 */
export function deriveSpecStatus(tasksMdContent: string | null): DocStatus {
  if (tasksMdContent === null) {
    return "planned";
  }
  const hasUnchecked = /^- \[ \] T/m.test(tasksMdContent);
  return hasUnchecked ? "in-progress" : "shipped";
}
