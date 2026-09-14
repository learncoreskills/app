import { describe, expect, it } from "vitest";

import { blogPosts } from "./index.js";

describe("loadBlog (via blogPosts)", () => {
  it("finds real blog posts and excludes non-post files", () => {
    const ids = blogPosts.map((p) => p.id);
    expect(ids).toContain("daily-practice-and-docs");
    expect(ids).not.toContain("README");
    expect(ids).not.toContain("CLAUDE");
  });

  it("gives every post a non-empty summary", () => {
    for (const post of blogPosts) {
      expect(post.summary.length).toBeGreaterThan(0);
    }
  });

  it("sorts posts newest first", () => {
    const dates = blogPosts.map((p) => p.date);
    const sorted = [...dates].sort((a, b) => b.localeCompare(a));
    expect(dates).toEqual(sorted);
  });
});
