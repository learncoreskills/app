const BLOG_FILENAME_PATTERN = /^(\d{4}-\d{2}-\d{2})-(.+)\.md$/;

/** Never throws — non-post files (README.md, CLAUDE.md, ...) simply return null. */
export function parseBlogFilename(filename: string): { date: string; id: string } | null {
  const match = BLOG_FILENAME_PATTERN.exec(filename);
  const date = match?.[1];
  const id = match?.[2];
  if (date === undefined || id === undefined) {
    return null;
  }
  return { date, id };
}
