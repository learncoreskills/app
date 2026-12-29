import { describe, expect, it } from "vitest";

import { listGuides } from "../content/loadGuides.js";
import { guideBodyHtml } from "./prerenderBody.js";
import { pageMetadataFor } from "./pageMetadata.js";
import { allRoutes } from "./routes.js";
import { sitemapEntriesFrom } from "./sitemap.js";
import { isIndexable, pageIndexability } from "./thinPages.js";

const SITE = "https://learncoreskills.com";
const guideRoutes = () => allRoutes().filter((r) => r.kind === "guide");

describe("help guide routes", () => {
  it("emits every guide in both languages", () => {
    const slugs = listGuides("en").map((g) => g.slug);
    expect(slugs.length).toBeGreaterThan(0);
    for (const slug of slugs) {
      for (const lang of ["en", "fr"] as const) {
        expect(guideRoutes().some((r) => r.path === `/docs/${slug}` && r.lang === lang), `${lang}/${slug}`).toBe(true);
      }
    }
    expect(allRoutes().some((r) => r.kind === "docsIndex")).toBe(true);
  });

  it("lists every guide in the sitemap and none is thin", () => {
    const locs = new Set(sitemapEntriesFrom(allRoutes()).map((e) => e.loc));
    for (const route of guideRoutes()) {
      expect(pageIndexability(route).status, route.path).toBe("ok");
      expect(isIndexable(route)).toBe(true);
      expect(locs.has(`${SITE}/${route.lang}${route.path}`)).toBe(true);
    }
  });

  it("keeps internal documents out of the sitemap and marks them noindex", () => {
    const docs = allRoutes().filter((r) => r.kind === "doc");
    expect(docs.length).toBeGreaterThan(0);
    const locs = sitemapEntriesFrom(allRoutes()).map((e) => e.loc);
    for (const route of docs) {
      expect(pageMetadataFor(route).noindex, route.path).toBe(true);
      expect(locs).not.toContain(`${SITE}/${route.lang}${route.path}`);
    }
  });

  it("derives distinct metadata from the guide frontmatter", () => {
    const docsIndexMeta = pageMetadataFor({ path: "/docs", lang: "en", kind: "docsIndex", sourceId: null });
    for (const guide of listGuides("en")) {
      const en = pageMetadataFor({ path: `/docs/${guide.slug}`, lang: "en", kind: "guide", sourceId: guide.slug });
      const fr = pageMetadataFor({ path: `/docs/${guide.slug}`, lang: "fr", kind: "guide", sourceId: guide.slug });
      expect(en.title).toContain(guide.title);
      expect(en.noindex).toBeUndefined();
      expect(en.title).not.toBe(fr.title);
      expect(en.description).not.toBe(fr.description);
      expect(en.description).not.toBe(docsIndexMeta.description);
    }
  });

  it("writes the guide text into the static HTML", () => {
    const guide = listGuides("fr")[0]!;
    const html = guideBodyHtml(guide);
    expect(html).toContain(guide.title.replace(/&/g, "&amp;"));
    expect(html.length).toBeGreaterThan(guide.body.length / 2);
  });
});
