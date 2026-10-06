import { describe, expect, it } from "vitest";

import { allRoutes } from "./routes.js";
import { buildSitemapXml, sitemapEntriesFrom } from "./sitemap.js";
import { isIndexable } from "./thinPages.js";
import type { RouteDescriptor } from "./types.js";

const FIXTURE_ROUTES: RouteDescriptor[] = [
  { path: "/", lang: "en", kind: "home", sourceId: null },
  { path: "/", lang: "fr", kind: "home", sourceId: null },
  { path: "/parent", lang: "en", kind: "parent", sourceId: null },
  { path: "/parent", lang: "fr", kind: "parent", sourceId: null },
  { path: "/subjects/mathematics", lang: "en", kind: "subject", sourceId: "mathematics" },
  { path: "/subjects/mathematics", lang: "fr", kind: "subject", sourceId: "mathematics" },
  { path: "/docs", lang: "en", kind: "docsIndex", sourceId: null },
  { path: "/docs", lang: "fr", kind: "docsIndex", sourceId: null },
  { path: "/docs/example", lang: "en", kind: "doc", sourceId: "example" },
  { path: "/docs/example", lang: "fr", kind: "doc", sourceId: "example" },
  { path: "/blog", lang: "en", kind: "blogIndex", sourceId: null },
  { path: "/blog", lang: "fr", kind: "blogIndex", sourceId: null },
  { path: "/blog/example-post", lang: "en", kind: "blogPost", sourceId: "example-post" },
  { path: "/blog/example-post", lang: "fr", kind: "blogPost", sourceId: "example-post" },
  { path: "/", lang: "en", kind: "legacyRedirect", sourceId: null },
];

describe("sitemapEntriesFrom", () => {
  // 041-syllabus-grade-url-structure (T015): the old flat syllabus/activity URLs are also
  // `legacyRedirect`-kind descriptors (routes.ts's legacySyllabusOrActivityRedirects) — same kind
  // as the pre-existing bare-language-redirect case, so the existing `kind !== "legacyRedirect"`
  // filter already excludes them with no code change; this test pins that with a fixture carrying
  // a `redirectTo` field (the new one this feature adds), rather than merely assuming it holds.
  it("excludes a syllabus/activity legacyRedirect (with redirectTo) the same way it excludes any other legacyRedirect", () => {
    const routesWithSyllabusRedirect: RouteDescriptor[] = [
      ...FIXTURE_ROUTES,
      {
        path: "/subjects/mathematics/count-to-20.html",
        lang: "en",
        kind: "legacyRedirect",
        sourceId: "/subjects/mathematics/count-to-20.html",
        redirectTo: "/en/subjects/mathematics/G1/syllabus/count-to-20.html",
      },
    ];
    const entries = sitemapEntriesFrom(routesWithSyllabusRedirect);
    expect(entries).toHaveLength(sitemapEntriesFrom(FIXTURE_ROUTES).length);
    expect(entries.some((e) => e.loc.includes("count-to-20"))).toBe(false);
  });

  it("returns 1:1 output length excluding legacyRedirect and unlisted pages, with correct lang/loc per entry", () => {
    const entries = sitemapEntriesFrom(FIXTURE_ROUTES);
    // The fixture's /docs/example is not a real document, so it is (correctly) not listed.
    const nonRedirect = FIXTURE_ROUTES.filter((r) => r.kind !== "legacyRedirect" && isIndexable(r));
    expect(entries).toHaveLength(nonRedirect.length);
    for (const [i, entry] of entries.entries()) {
      const route = nonRedirect[i]!;
      expect(entry.lang).toBe(route.lang);
      expect(entry.loc).toBe(`https://learncoreskills.com/${route.lang}${route.path === "/" ? "" : route.path}`);
    }
  });

  it("matches the real allRoutes() indexable, non-legacyRedirect routes exactly (SC-001, FR-020)", () => {
    const routes = allRoutes();
    const listed = routes.filter((r) => r.kind !== "legacyRedirect" && isIndexable(r));
    expect(sitemapEntriesFrom(routes)).toHaveLength(listed.length);
  });
});

describe("buildSitemapXml", () => {
  it("produces well-formed, parseable XML with every entry and correct hreflang links", () => {
    const entries = sitemapEntriesFrom(FIXTURE_ROUTES);
    const xml = buildSitemapXml(entries);

    const doc = new DOMParser().parseFromString(xml, "text/xml");
    const urls = doc.getElementsByTagName("url");
    expect(urls.length).toBe(entries.length);

    for (const entry of entries) {
      expect(xml).toContain(`<loc>${entry.loc}</loc>`);
    }
    // Every home page's <url> should cross-link both languages via hreflang.
    expect(xml).toContain('hreflang="en" href="https://learncoreskills.com/en"');
    expect(xml).toContain('hreflang="fr" href="https://learncoreskills.com/fr"');
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
  });
});
