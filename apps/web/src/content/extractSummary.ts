const MAX_SUMMARY_LENGTH = 200;

/** The document's first paragraph after its title, collapsed to one line and trimmed to length. */
export function extractSummary(markdown: string): string {
  const withoutTitle = markdown.replace(/^#\s+.+$/m, "");
  const firstParagraph = withoutTitle
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .find((block) => block.length > 0);

  if (firstParagraph === undefined) {
    return "";
  }

  const collapsed = firstParagraph.replace(/\s+/g, " ").trim();
  if (collapsed.length <= MAX_SUMMARY_LENGTH) {
    return collapsed;
  }

  const truncated = collapsed.slice(0, MAX_SUMMARY_LENGTH);
  const lastSpace = truncated.lastIndexOf(" ");
  return `${truncated.slice(0, lastSpace > 0 ? lastSpace : MAX_SUMMARY_LENGTH)}…`;
}
