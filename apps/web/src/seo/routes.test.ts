import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { blogPosts, documentationEntries, ensureBlogPostsLoaded } from "../content/index.js";
import { allSubjects } from "../domain/curriculum/curriculum.js";
import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import { allRoutes } from "./routes.js";

const FIXTURE_POSTS = [
  { id: "post-a", date: "2026-09-14", title: "Post A", summary: "Summary A", contentUrl: "post-a.md" },
];

describe("allRoutes", () => {
  // 029-independent-deployment: blogRoutes() now reads blogPosts, which is populated by a runtime
  // fetch (content/index.ts). test-setup.ts's own global beforeEach calls resetBlogPostsForTests()
  // before this one runs, so every test here re-populates it against a stubbed fetch.
  beforeEach(async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ entries: FIXTURE_POSTS, generatedAt: new Date().toISOString() }),
      })),
    );
    await ensureBlogPostsLoaded();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("produces both an en and an fr descriptor for every non-legacyRedirect path", () => {
    const routes = allRoutes().filter((r) => r.kind !== "legacyRedirect");
    const byPath = new Map<string, Set<string>>();
    for (const route of routes) {
      const langs = byPath.get(route.path) ?? new Set<string>();
      langs.add(route.lang);
      byPath.set(route.path, langs);
    }
    for (const [path, langs] of byPath) {
      expect(langs, `path ${path} missing a language`).toEqual(new Set(["en", "fr"]));
    }
  });

  it("produces the expected total non-legacyRedirect route count from real content", () => {
    const routes = allRoutes().filter((r) => r.kind !== "legacyRedirect");
    const trackedIds = allSubjects.map((s) => s.id);
    const subjectCount = new Set([
      ...trackedIds,
      ...skillsFrameworkDomains.map((d) => d.domainKey),
    ]).size;
    const docCount = documentationEntries.length;
    const blogPostCount = blogPosts.length;
    const expected = (1 + subjectCount + 1 + docCount + 1 + blogPostCount + 1) * 2;
    expect(routes).toHaveLength(expected);
  });

  it("produces exactly one legacyRedirect descriptor per distinct path except '/' (the SPA shell, not a legacy redirect)", () => {
    const routes = allRoutes();
    const canonicalPaths = new Set(
      routes.filter((r) => r.kind !== "legacyRedirect").map((r) => r.path),
    );
    const legacyRoutes = routes.filter((r) => r.kind === "legacyRedirect");
    expect(legacyRoutes).toHaveLength(canonicalPaths.size - 1);
    expect(legacyRoutes.some((r) => r.path === "/")).toBe(false);
    const legacyPaths = legacyRoutes.map((r) => r.path);
    expect(new Set(legacyPaths).size).toBe(legacyPaths.length);
    for (const route of legacyRoutes) {
      expect(route.lang).toBe("en");
    }
  });

  it("keeps the path after :lang identical across languages for the same logical page", () => {
    const routes = allRoutes().filter((r) => r.kind !== "legacyRedirect");
    const enPaths = new Set(routes.filter((r) => r.lang === "en").map((r) => r.path));
    const frPaths = new Set(routes.filter((r) => r.lang === "fr").map((r) => r.path));
    expect(frPaths).toEqual(enPaths);
  });
});
