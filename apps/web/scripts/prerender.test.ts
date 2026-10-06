import { describe, expect, it } from "vitest";

import { assertArticlesPublished, countArticles, guardArticles } from "./zeroArticleGuard.js";

const article = (lang: string) => ({ id: `a-${lang}`, kind: "article", lang });
const respond = (body: unknown, status = 200) =>
  (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;

describe("zero-article guard", () => {
  it("fails on an empty index", async () => {
    await expect(guardArticles("https://x.test", respond({ entries: [] }))).rejects.toThrow(/no published articles/);
  });

  it("fails when only one language has articles", async () => {
    await expect(guardArticles("https://x.test", respond({ entries: [article("en")] }))).rejects.toThrow(/fr/);
  });

  it("ignores news and entries without kind/lang", () => {
    expect(countArticles({ entries: [{ kind: "news", lang: "en" }, { id: "old" }] })).toEqual({ en: 0, fr: 0 });
  });

  it("passes with articles in both languages", async () => {
    const counts = await guardArticles("https://x.test", respond({ entries: [article("en"), article("fr")] }));
    expect(counts).toEqual({ en: 1, fr: 1 });
  });

  it("fails when the index is unreachable or not ok", async () => {
    const boom = (async () => {
      throw new Error("offline");
    }) as typeof fetch;
    await expect(guardArticles("https://x.test", boom)).rejects.toThrow(/unreachable/);
    await expect(guardArticles("https://x.test", respond({}, 404))).rejects.toThrow(/HTTP 404/);
  });

  it("assertArticlesPublished accepts counts above zero", () => {
    expect(() => assertArticlesPublished({ en: 3, fr: 1 })).not.toThrow();
  });
});
