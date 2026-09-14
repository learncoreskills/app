export type { BlogPost, DocStatus, DocumentationEntry } from "./types.js";
export { deriveSpecStatus } from "./deriveSpecStatus.js";
export { parseBlogFilename } from "./parseBlogFilename.js";

import { loadBlog } from "./loadBlog.js";
import { loadNarrativeDocs } from "./loadNarrativeDocs.js";
import { loadSpecs } from "./loadSpecs.js";

export const documentationEntries = [...loadSpecs(), ...loadNarrativeDocs()];
export const blogPosts = loadBlog();
