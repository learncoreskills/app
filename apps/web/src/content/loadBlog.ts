import { extractSummary } from "./extractSummary.js";
import { extractTitle } from "./extractTitle.js";
import { parseBlogFilename } from "./parseBlogFilename.js";
import type { BlogPost } from "./types.js";

const blogModules = import.meta.glob("../../../../../blog/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export function loadBlog(): BlogPost[] {
  const posts: BlogPost[] = [];

  for (const [path, content] of Object.entries(blogModules)) {
    const filename = path.split("/").pop() ?? path;
    const parsed = parseBlogFilename(filename);
    if (parsed === null) {
      continue;
    }
    posts.push({
      id: parsed.id,
      date: parsed.date,
      title: extractTitle(content, parsed.id),
      summary: extractSummary(content),
      content,
    });
  }

  return posts.sort((a, b) => b.date.localeCompare(a.date));
}
