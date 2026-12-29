/**
 * Readable-word count of a markdown body (058-adsense-compliance, contracts/ad-eligibility.md §1).
 * KEEP IDENTICAL to blog/scripts/readableWords.ts — both repos test the same case table
 * (tests/readableWords.test.ts there, this folder's readableWords.test.ts here) so they cannot
 * drift. Strips code, HTML, link targets, markers and bare URLs, then counts whitespace-separated
 * tokens that contain a letter or a digit.
 */
export function readableWordCount(markdown: string): number {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(/`[^`\n]*`/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, "")
    .replace(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/gm, "")
    .replace(/^[ \t]*>+[ \t]?/gm, "")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[*_~|]+/g, " ");
  return text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}
