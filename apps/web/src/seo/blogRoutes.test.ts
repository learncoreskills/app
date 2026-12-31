import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { blogPosts, ensureBlogPostsLoaded } from "../content/index.js";
import { resetMathExercisesForTests } from "../content/prerenderMathExercises.js";
import { pageMetadataFor } from "./pageMetadata.js";
import { allRoutes } from "./routes.js";
import { seedMathSyllabusForTests } from "./seedTopicsForTests.js";
import { buildSitemapXml, sitemapEntriesFrom } from "./sitemap.js";

const article = (lang: "en" | "fr", slug: string, extra: Record<string, unknown> = {}) => ({
  id: `2026-10-20-${slug}.${lang}`,
  date: "2026-10-20",
  title: `${slug} ${lang}`,
  summary: `Summary ${lang}`,
  contentUrl: `2026-10-20-${slug}.${lang}.md`,
  slug,
  lang,
  kind: "article",
  grade: "G1–G2",
  topics: ["PV"],
  words: 900,
  reviewed: true,
  ...extra,
});

const ENTRIES = [
  article("en", "place-value"),
  article("fr", "place-value"),
  article("en", "english-only"),
  { id: "2026-09-12-kicking-off.en", date: "2026-09-12", title: "Day 1", summary: "s", contentUrl: "x.md", slug: "kicking-off", lang: "en", kind: "news", topics: [], words: 100, reviewed: false },
];

describe("blog routes (058: language-true, counterpart-only hreflang)", () => {
  beforeEach(async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ entries: ENTRIES, generatedAt: "2026-10-20T00:00:00Z" }) })),
    );
    await ensureBlogPostsLoaded();
    resetMathExercisesForTests();
    seedMathSyllabusForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetMathExercisesForTests();
  });

  const postRoutes = () => allRoutes().filter((r) => r.kind === "blogPost");

  it("serves each post only under its own language", () => {
    const routes = postRoutes();
    expect(routes).toHaveLength(blogPosts.length);
    expect(routes.find((r) => r.sourceId === "2026-10-20-place-value.fr")?.lang).toBe("fr");
    expect(routes.find((r) => r.sourceId === "2026-10-20-english-only.en")?.lang).toBe("en");
    expect(routes.some((r) => r.lang === "fr" && r.sourceId === "2026-10-20-english-only.en")).toBe(false);
  });

  it("links true counterparts with hreflang plus x-default = English", () => {
    const fr = postRoutes().find((r) => r.sourceId === "2026-10-20-place-value.fr")!;
    const { hreflangAlternates, structuredData } = pageMetadataFor(fr);
    expect(hreflangAlternates).toEqual([
      { lang: "fr", url: "https://imki.org/fr/blog/2026-10-20-place-value.fr" },
      { lang: "en", url: "https://imki.org/en/blog/2026-10-20-place-value.en" },
      { lang: "x-default", url: "https://imki.org/en/blog/2026-10-20-place-value.en" },
    ]);
    expect(structuredData?.inLanguage).toBe("fr");
  });

  it("emits no hreflang for a post without a counterpart", () => {
    const only = postRoutes().find((r) => r.sourceId === "2026-10-20-english-only.en")!;
    expect(pageMetadataFor(only).hreflangAlternates).toEqual([]);
  });

  it("redirects the old diary URLs (bare, /en and /fr) to the English page under its new id", () => {
    const legacy = allRoutes().filter((r) => r.kind === "legacyRedirect" && r.sourceId === "2026-09-12-kicking-off.en");
    expect(legacy.map((r) => r.path).sort()).toEqual(["/blog/kicking-off", "/en/blog/kicking-off", "/fr/blog/kicking-off"]);
    for (const route of legacy) expect(route.redirectTo).toBe("/en/blog/2026-09-12-kicking-off.en");
  });

  it("does not redirect new articles (they never had an old URL)", () => {
    expect(allRoutes().some((r) => r.kind === "legacyRedirect" && r.path.includes("/blog/") && r.path.includes("place-value"))).toBe(false);
  });

  it("lists every post in the sitemap under its own language, with counterpart alternates", () => {
    const entries = sitemapEntriesFrom(allRoutes());
    const locs = entries.map((e) => e.loc);
    expect(locs).toContain("https://imki.org/fr/blog/2026-10-20-place-value.fr");
    expect(locs).toContain("https://imki.org/en/blog/2026-10-20-english-only.en");
    expect(locs).not.toContain("https://imki.org/fr/blog/2026-10-20-english-only.fr");
    expect(locs.some((l) => l.includes("/fr/blog/kicking-off"))).toBe(false);

    const xml = buildSitemapXml(entries);
    expect(xml).toContain('hreflang="x-default" href="https://imki.org/en/blog/2026-10-20-place-value.en"');
    const englishOnly = xml.split("<url>").find((b) => b.includes("2026-10-20-english-only.en"))!;
    expect(englishOnly).not.toContain("hreflang");
  });
});
