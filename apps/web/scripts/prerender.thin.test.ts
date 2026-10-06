import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { documentationEntries, ensureBlogPostsLoaded } from "../src/content/index.js";
import { resetMathExercisesForTests } from "../src/content/prerenderMathExercises.js";
import { pageMetadataFor } from "../src/seo/pageMetadata.js";
import { allRoutes } from "../src/seo/routes.js";
import { seedMathSyllabusForTests } from "../src/seo/seedTopicsForTests.js";
import { sitemapEntriesFrom } from "../src/seo/sitemap.js";
import {
  THIN_PAGE_WORDS,
  isIndexable,
  pageIndexability,
  thinPageReport,
  thinTotalsBySubject,
} from "../src/seo/thinPages.js";
import type { RouteDescriptor, SyllabusItemRouteDescriptor } from "../src/seo/types.js";

const SITE = "https://learncoreskills.com";

describe("thin-page rule (058 US5, FR-020/FR-027)", () => {
  beforeEach(async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ entries: [], generatedAt: "x" }) })),
    );
    await ensureBlogPostsLoaded();
    resetMathExercisesForTests();
    seedMathSyllabusForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetMathExercisesForTests();
  });

  const skillRoute = (skillId: string, lang: "en" | "fr" = "en"): SyllabusItemRouteDescriptor | undefined =>
    allRoutes().find((r): r is SyllabusItemRouteDescriptor => r.kind === "syllabusEntry" && r.lang === lang && (r as SyllabusItemRouteDescriptor).skillId === skillId);

  it("uses the same 300-word threshold as an ad", () => {
    expect(THIN_PAGE_WORDS).toBe(300);
  });

  it("indexes an enriched skill page in both languages", () => {
    for (const lang of ["en", "fr"] as const) {
      const route = skillRoute("K-NS-4", lang);
      expect(route, `route K-NS-4 ${lang}`).toBeDefined();
      const result = pageIndexability(route!);
      expect(result.status).toBe("ok");
      expect(result.readableWords).toBeGreaterThanOrEqual(THIN_PAGE_WORDS);
      expect(isIndexable(route!)).toBe(true);
      expect(pageMetadataFor(route!).noindex).toBeUndefined();
    }
  });

  it("treats a skill with no enrichment as thin: noindex, and not in the sitemap", () => {
    const route = skillRoute("K-NS-7")!;
    const result = pageIndexability(route);
    expect(result.status).toBe("thin");
    expect(result.readableWords).toBeLessThan(THIN_PAGE_WORDS);
    expect(pageMetadataFor(route).noindex).toBe(true);
    expect(sitemapEntriesFrom(allRoutes()).some((e) => e.loc === `${SITE}/en${route.path}`)).toBe(false);
  });

  it("treats a bare label (a reference-only subject skill) as thin", () => {
    const route = allRoutes().find((r) => r.kind === "syllabusEntry" && r.lang === "en" && r.path.startsWith("/science/"));
    expect(route).toBeDefined();
    expect(isIndexable(route!)).toBe(false);
  });

  it("never indexes an internal specification document", () => {
    const spec = documentationEntries.find((entry) => entry.category === "spec");
    expect(spec, "this checkout has spec documents").toBeDefined();
    const route: RouteDescriptor = { path: `/docs/${spec!.id}`, lang: "en", kind: "doc", sourceId: spec!.id };
    expect(pageIndexability(route).status).toBe("internal");
    expect(pageMetadataFor(route).noindex).toBe(true);
    expect(isIndexable(route)).toBe(false);
  });

  it("never indexes a redirect", () => {
    expect(isIndexable({ path: "/old", lang: "en", kind: "legacyRedirect", sourceId: null, redirectTo: "/en/new" })).toBe(false);
  });

  it("does not measure hand-written pages", () => {
    for (const kind of ["home", "parent", "docsIndex", "blogIndex", "legal"] as const) {
      const route: RouteDescriptor = { path: `/${kind}`, lang: "en", kind, sourceId: kind === "legal" ? "privacy" : null };
      expect(pageIndexability(route)).toEqual({ readableWords: null, status: "ok" });
    }
  });

  it("agrees with the sitemap: every listed page is not thin and every thin page is unlisted", () => {
    const routes = allRoutes();
    const report = thinPageReport(routes.filter((r) => r.kind !== "legacyRedirect"));
    const listed = new Set(sitemapEntriesFrom(routes).map((e) => e.loc));
    expect(report.length).toBeGreaterThan(1000);
    for (const entry of report) {
      const loc = `${SITE}/${entry.lang}${entry.path === "/" ? "" : entry.path}`;
      expect(listed.has(loc), `${loc} thin=${entry.thin}`).toBe(!entry.thin);
    }
  });

  it("reports thin totals per subject, most thin first", () => {
    const totals = thinTotalsBySubject(thinPageReport(allRoutes().filter((r) => r.kind !== "legacyRedirect")));
    expect(totals.length).toBeGreaterThan(1);
    expect(totals.every((t) => t.thin <= t.total)).toBe(true);
    expect(totals.map((t) => t.thin)).toEqual([...totals.map((t) => t.thin)].sort((a, b) => b - a));
    const math = totals.find((t) => t.subject === "mathematics");
    expect(math?.total).toBeGreaterThan(0);
    // Batch 1 enriched six skills in each language, so mathematics is no longer entirely thin.
    expect(math!.thin).toBeLessThan(math!.total);
  });
});
