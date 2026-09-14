/** The document's first "# Heading" line, or fallback if none exists (data-model.md Validation rules). */
export function extractTitle(markdown: string, fallback: string): string {
  const match = /^#\s+(.+)$/m.exec(markdown);
  return match?.[1]?.trim() ?? fallback;
}
