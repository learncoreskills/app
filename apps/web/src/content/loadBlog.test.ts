import { afterEach, describe, expect, it, vi } from "vitest";

import { blogPosts, ensureBlogPostsLoaded, resetBlogPostsForTests } from "./index.js";
import { fetchBlogIndex, fetchBlogPostContent } from "./loadBlog.js";

function jsonResponse(body: unknown): Response {
  return { ok: true, status: 200, json: async () => body } as Response;
}

const REAL_ENTRIES = [
  {
    id: "daily-practice-and-docs",
    date: "2026-09-14",
    title: "Day 3: a smarter daily practice",
    summary: "Today we shipped the daily practice engine.",
    contentUrl: "daily-practice-and-docs.md",
  },
  {
    id: "kicking-off-the-project",
    date: "2026-09-12",
    title: "Day 1: kicking off",
    summary: "We started building today.",
    contentUrl: "kicking-off-the-project.md",
  },
];

describe("fetchBlogIndex (029-independent-deployment: runtime fetch, contracts/content-index-contract.md)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("produces the same listing (title, summary, date) as today's build-time loadBlog() did, sorted newest first regardless of publish-time order (§2)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ entries: REAL_ENTRIES, generatedAt: "2026-09-21T00:00:00.000Z" })));

    const result = await fetchBlogIndex();

    expect(result.status).toBe("loaded");
    if (result.status !== "loaded") throw new Error("expected loaded");
    expect(result.posts.map((p) => p.id)).toEqual(["daily-practice-and-docs", "kicking-off-the-project"]);
    expect(result.posts[0]).toMatchObject({
      id: "daily-practice-and-docs",
      date: "2026-09-14",
      title: "Day 3: a smarter daily practice",
      summary: "Today we shipped the daily practice engine.",
      contentUrl: "daily-practice-and-docs.md",
    });
  });

  it("excludes non-post files the way parseBlogFilename used to (no README/CLAUDE entries can even reach the index — that filtering now happens at publish time, blog/scripts/buildIndex.ts)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ entries: REAL_ENTRIES, generatedAt: "2026-09-21T00:00:00.000Z" })));

    const result = await fetchBlogIndex();

    expect(result.status).toBe("loaded");
    if (result.status !== "loaded") throw new Error("expected loaded");
    const ids = result.posts.map((p) => p.id);
    expect(ids).not.toContain("README");
    expect(ids).not.toContain("CLAUDE");
  });

  it('reports "unavailable" on a non-2xx response, rather than crashing or showing stale content (§3)', async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 500 }) as Response));

    const result = await fetchBlogIndex();

    expect(result).toEqual({ status: "unavailable" });
  });

  it('reports "unavailable" on a network error (§3)', async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network error");
      }),
    );

    const result = await fetchBlogIndex();

    expect(result).toEqual({ status: "unavailable" });
  });

  it('reports "unavailable" on a malformed payload (not a well-formed ContentIndex)', async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ not: "a content index" })));

    const result = await fetchBlogIndex();

    expect(result).toEqual({ status: "unavailable" });
  });
});

describe("fetchBlogPostContent", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches the post's markdown body from /blog/<contentUrl>", async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200, text: async () => "# Title\n\nBody." }) as Response);
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchBlogPostContent("some-post.md");

    expect(result).toEqual({ status: "loaded", content: "# Title\n\nBody." });
    expect(fetchMock).toHaveBeenCalledWith("/blog/some-post.md");
  });

  it('reports "unavailable" for one entry\'s content fetch failure without affecting the listing (§3)', async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404 }) as Response));

    const result = await fetchBlogPostContent("missing-post.md");

    expect(result).toEqual({ status: "unavailable" });
  });
});

describe("blogPosts (content/index.ts, ensureBlogPostsLoaded)", () => {
  afterEach(() => {
    resetBlogPostsForTests();
    vi.unstubAllGlobals();
  });

  it("populates the shared blogPosts array in place once the fetch resolves", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ entries: REAL_ENTRIES, generatedAt: "2026-09-21T00:00:00.000Z" })));

    expect(blogPosts).toHaveLength(0);
    const status = await ensureBlogPostsLoaded();

    expect(status).toBe("loaded");
    expect(blogPosts.map((p) => p.id)).toEqual(["daily-practice-and-docs", "kicking-off-the-project"]);
  });

  it("leaves blogPosts empty and resolves 'unavailable' on fetch failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network error");
      }),
    );

    const status = await ensureBlogPostsLoaded();

    expect(status).toBe("unavailable");
    expect(blogPosts).toHaveLength(0);
  });
});
