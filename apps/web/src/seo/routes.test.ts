import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { blogPosts, documentationEntries, ensureBlogPostsLoaded } from "../content/index.js";
import { prerenderMathExercises, resetMathExercisesForTests } from "../content/prerenderMathExercises.js";
import { allSubjects } from "../domain/curriculum/curriculum.js";
import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "../domain/curriculum/skillsFrameworkSkills.js";
import { uniqueSlugFor } from "../domain/curriculum/subjectSyllabus.js";
import { allRoutes } from "./routes.js";

const FIXTURE_POSTS = [
  { id: "post-a", date: "2026-09-14", title: "Post A", summary: "Summary A", contentUrl: "post-a.md" },
];

const GRADE_TIERS: SkillsFrameworkTier[] = ["P", "G1", "G2", "G3", "G4", "G5"];

/** Total syllabusEntry routes (someimprovements.md #8): one per skillsFrameworkSkillsByDomain
 *  label, across every subject (tracked ids plus reference-only domains) and every grade tier —
 *  same source syllabusEntryRoutes() itself reads, so this stays correct as content grows. */
function expectedSyllabusEntryCount(): number {
  const trackedIds = allSubjects.map((s) => s.id);
  const referenceIds = skillsFrameworkDomains.map((d) => d.domainKey).filter((id) => !trackedIds.includes(id));
  const allIds = [...trackedIds, ...referenceIds];
  return allIds.reduce(
    (sum, id) =>
      sum + GRADE_TIERS.reduce((tierSum, tier) => tierSum + (skillsFrameworkSkillsByDomain[id]?.[tier]?.length ?? 0), 0),
    0,
  );
}

describe("allRoutes", () => {
  // 029-independent-deployment: blogRoutes() now reads blogPosts, which is populated by a runtime
  // fetch (content/index.ts). test-setup.ts's own global beforeEach calls resetBlogPostsForTests()
  // before this one runs, so every test here re-populates it against a stubbed fetch.
  // someimprovements.md (#8): prerenderMathExercises stays empty in every test here (no test seeds
  // it) — activityRoutes() only ever contributes routes when the prerender script itself calls
  // ensureMathExercisesLoadedForPrerender, so it's reset (not fetched) to keep these tests isolated
  // from and unaffected by that separate, dedicated test file's own seeding.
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
    resetMathExercisesForTests();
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
    // someimprovements.md (#8): syllabusEntry routes (every subject/grade's framework bullets) and
    // activity routes (real Mathematics exercises — empty here, see this file's beforeEach) join
    // the existing per-page counts.
    const syllabusEntryCount = expectedSyllabusEntryCount();
    const activityCount = 0;
    const expected =
      (1 + subjectCount + 1 + docCount + 1 + blogPostCount + 1) * 2 + (syllabusEntryCount + activityCount) * 2;
    expect(routes).toHaveLength(expected);
  });

  it("produces exactly one legacyRedirect descriptor per distinct non-.html path except '/' (the SPA shell, not a legacy redirect)", () => {
    const routes = allRoutes();
    // someimprovements.md (#8): a syllabusEntry/activity route's path already ends in `.html` and
    // has no bare-path predecessor to redirect from (routes.ts's legacyRedirectRoutes excludes
    // them) — this invariant now only covers the pre-existing directory-style paths.
    const canonicalPaths = new Set(
      routes.filter((r) => r.kind !== "legacyRedirect" && !r.path.endsWith(".html")).map((r) => r.path),
    );
    const legacyRoutes = routes.filter((r) => r.kind === "legacyRedirect");
    expect(legacyRoutes).toHaveLength(canonicalPaths.size - 1);
    expect(legacyRoutes.some((r) => r.path === "/")).toBe(false);
    expect(legacyRoutes.some((r) => r.path.endsWith(".html"))).toBe(false);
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

  // someimprovements.md (#8): per-syllabus-entry and per-activity crawlable URLs.
  describe("syllabusEntry routes", () => {
    it("produces one /subjects/:id/:slug.html route per skillsFrameworkSkillsByDomain label, for a tracked subject", () => {
      const routes = allRoutes().filter(
        (r) => r.kind === "syllabusEntry" && r.lang === "en" && r.path.startsWith("/subjects/mathematics/"),
      );
      const expectedLabels = skillsFrameworkSkillsByDomain["mathematics"]?.P ?? [];
      const takenSlugs = new Set<string>();
      const expectedPaths = expectedLabels.map((label) => `/subjects/mathematics/${uniqueSlugFor(label, takenSlugs)}.html`);
      for (const path of expectedPaths) {
        expect(routes.some((r) => r.path === path), `expected a route at ${path}`).toBe(true);
      }
    });

    it("produces one /subjects/:id/:slug.html route per label for a reference-only domain too", () => {
      const routes = allRoutes().filter(
        (r) => r.kind === "syllabusEntry" && r.lang === "en" && r.path.startsWith("/subjects/science/"),
      );
      const expectedCount = (["P", "G1", "G2", "G3", "G4", "G5"] as const).reduce(
        (sum, tier) => sum + (skillsFrameworkSkillsByDomain["science"]?.[tier]?.length ?? 0),
        0,
      );
      expect(routes).toHaveLength(expectedCount);
    });

    it("never produces a path ending in .html for the /subjects/:id page itself (kind 'subject')", () => {
      const subjectRoutes = allRoutes().filter((r) => r.kind === "subject");
      expect(subjectRoutes.every((r) => !r.path.endsWith(".html"))).toBe(true);
    });
  });

  describe("activity routes", () => {
    afterEach(() => {
      resetMathExercisesForTests();
    });

    it("produces no activity routes when prerenderMathExercises is empty", () => {
      const routes = allRoutes().filter((r) => r.kind === "activity");
      expect(routes).toEqual([]);
    });

    it("produces one /subjects/mathematics/activities/:key.html route per exercise, deduped by key", () => {
      prerenderMathExercises.push(
        { key: "addition", label: "Addition" } as (typeof prerenderMathExercises)[number],
        { key: "addition", label: "Addition (duplicate reference)" } as (typeof prerenderMathExercises)[number],
        { key: "subtraction", label: "Subtraction" } as (typeof prerenderMathExercises)[number],
      );

      const routes = allRoutes().filter((r) => r.kind === "activity" && r.lang === "en");

      expect(routes.map((r) => r.path).sort()).toEqual([
        "/subjects/mathematics/activities/addition.html",
        "/subjects/mathematics/activities/subtraction.html",
      ]);
    });
  });
});
