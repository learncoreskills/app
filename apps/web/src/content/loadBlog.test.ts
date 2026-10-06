import { afterEach, describe, expect, it, vi } from "vitest";

import type { BlogPost } from "./types.js";
import { blogPosts, ensureBlogPostsLoaded, resetBlogPostsForTests } from "./index.js";
import { counterpart, fetchBlogBodiesForPrerender, fetchBlogIndex, fetchBlogPostContent, splitPosts } from "./loadBlog.js";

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

describe("058 article fields", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const entry = (over: Record<string, unknown>) => ({
    id: "2026-10-20-place-value.en",
    date: "2026-10-20",
    title: "T",
    summary: "S",
    contentUrl: "x.md",
    slug: "place-value",
    lang: "en",
    kind: "article",
    grade: "G1–G2",
    topics: ["PV"],
    words: 900,
    reviewed: true,
    ...over,
  });

  it("reads the new fields and defaults a pre-058 entry to an English news post", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({ entries: [entry({}), { id: "old", title: "Old", contentUrl: "old.md", date: "2026-09-01" }], generatedAt: "x" }),
      ),
    );
    const result = await fetchBlogIndex();
    if (result.status !== "loaded") throw new Error("expected loaded");
    expect(result.posts[0]).toMatchObject({ slug: "place-value", lang: "en", kind: "article", grade: "G1–G2", words: 900, reviewed: true });
    expect(result.posts[1]).toMatchObject({ slug: "old", lang: "en", kind: "news", words: 0, reviewed: false });
  });

  it("rejects an index whose entry has an invalid lang", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ entries: [entry({ lang: "de" })], generatedAt: "x" })));
    expect(await fetchBlogIndex()).toEqual({ status: "unavailable" });
  });

  it("splits articles from news per language and finds the counterpart", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          entries: [
            entry({}),
            entry({ id: "2026-10-20-place-value.fr", lang: "fr" }),
            entry({ id: "2026-10-20-draft.en", slug: "draft", reviewed: false }),
            entry({ id: "n.en", slug: "n", kind: "news", reviewed: false }),
          ],
          generatedAt: "x",
        }),
      ),
    );
    const result = await fetchBlogIndex();
    if (result.status !== "loaded") throw new Error("expected loaded");
    const en = splitPosts(result.posts, "en");
    expect(en.articles.map((p) => p.id)).toEqual(["2026-10-20-place-value.en"]);
    expect(en.news.map((p) => p.id)).toEqual(["n.en"]);
    expect(splitPosts(result.posts, "fr").articles.map((p) => p.id)).toEqual(["2026-10-20-place-value.fr"]);
    const fr = result.posts.find((p) => p.lang === "fr")!;
    expect(counterpart(fr, result.posts)?.id).toBe("2026-10-20-place-value.en");
    expect(counterpart(result.posts.find((p) => p.id === "n.en")!, result.posts)).toBeUndefined();
  });
});

describe("fetchBlogBodiesForPrerender (058 FR-021)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const post = (id: string, kind: "article" | "news"): BlogPost => ({
    id, slug: id, lang: "en", kind, topics: [], words: 900, reviewed: true, date: "2026-10-20", title: id, summary: "", contentUrl: `${id}.md`, content: "",
  });

  it("fetches each post's markdown from the site origin", async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200, text: async () => "# Body" }) as unknown as Response);
    vi.stubGlobal("fetch", fetchMock);
    const bodies = await fetchBlogBodiesForPrerender([post("a", "article"), post("b", "news")], "https://learncoreskills.com");
    expect([...bodies.entries()]).toEqual([["a", "# Body"], ["b", "# Body"]]);
    expect(fetchMock).toHaveBeenCalledWith("https://learncoreskills.com/blog/a.md");
  });

  it("fails the build when an article's text cannot be fetched", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404 }) as Response));
    await expect(fetchBlogBodiesForPrerender([post("a", "article")], "https://x")).rejects.toThrow(/could not fetch the text of article "a"/);
  });

  it("skips project news whose text cannot be fetched", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404 }) as Response));
    expect((await fetchBlogBodiesForPrerender([post("n", "news")], "https://x")).size).toBe(0);
  });
});
