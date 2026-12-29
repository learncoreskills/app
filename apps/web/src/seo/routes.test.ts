import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { blogPosts, documentationEntries, ensureBlogPostsLoaded } from "../content/index.js";
import { listGuides } from "../content/loadGuides.js";
import { prerenderMathExercises, resetMathExercisesForTests } from "../content/prerenderMathExercises.js";
import { allSubjects } from "../domain/curriculum/curriculum.js";
import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "../domain/curriculum/skillsFrameworkSkills.js";
import { syllabus } from "@learncoreskills/subject-math";

import { skillUrlSlug } from "../domain/curriculum/subjectPaths.js";
import { activityUrlSlug, uniqueSlugFor } from "../domain/curriculum/subjectSyllabus.js";
import { mathTopicIdsForTier } from "../domain/curriculum/topics.js";
import { allRoutes } from "./routes.js";
import { seedMathSyllabusForTests } from "./seedTopicsForTests.js";

/** The skills of one syllabus level (057). */
const skillsAt = (tier: SkillsFrameworkTier) => syllabus.skills.filter((skill) => skill.level === tier);
const skillPath = (skill: (typeof syllabus.skills)[number]) =>
  `/mathematics/${skill.level.toLowerCase()}/${skill.topic.toLowerCase()}/${skillUrlSlug(skill)}`;

const FIXTURE_POSTS = [
  { id: "post-a", date: "2026-09-14", title: "Post A", summary: "Summary A", contentUrl: "post-a.md" },
];

const GRADE_TIERS: SkillsFrameworkTier[] = ["K", "G1", "G2", "G3", "G4", "G5", "G6"];

/** Total syllabusEntry routes (someimprovements.md #8): one per skillsFrameworkSkillsByDomain
 *  label for the reference-only domains, and one per detailed-syllabus skill (057) for Mathematics,
 *  across every grade tier — same sources syllabusEntryRoutes() itself reads. */
function expectedSyllabusEntryCount(): number {
  const trackedIds = allSubjects.map((s) => s.id);
  const referenceIds = skillsFrameworkDomains.map((d) => d.domainKey).filter((id) => !trackedIds.includes(id));
  const allIds = [...trackedIds, ...referenceIds];
  return allIds.reduce(
    (sum, id) =>
      sum +
      (id === "mathematics"
        ? syllabus.skills.length
        : GRADE_TIERS.reduce((tierSum, tier) => tierSum + (skillsFrameworkSkillsByDomain[id]?.[tier]?.length ?? 0), 0)),
    0,
  );
}

/** Grade/tab pages per subject and grade with syllabus content: a Syllabus page and an Activity
 *  page — except Mathematics (once its topics are known), which has the grade overview plus a
 *  Syllabus and an Activity page per topic present at that grade. */
function expectedSubjectGradePageCount(): number {
  const trackedIds = allSubjects.map((s) => s.id);
  const referenceIds = skillsFrameworkDomains.map((d) => d.domainKey).filter((id) => !trackedIds.includes(id));
  return [...trackedIds, ...referenceIds].reduce(
    (sum, id) =>
      sum +
      GRADE_TIERS.filter((tier) => (skillsFrameworkSkillsByDomain[id]?.[tier]?.length ?? 0) > 0).reduce(
        (tierSum, tier) => {
          const topics = id === "mathematics" ? mathTopicIdsForTier(tier).length : 0;
          return tierSum + (topics > 0 ? 1 + topics * 2 : 2);
        },
        0,
      ),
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
    // Mathematics paths nest under a topic, which needs the (here absent) module's syllabus.
    seedMathSyllabusForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetMathExercisesForTests();
  });

  it("produces both an en and an fr descriptor for every non-legacyRedirect path", () => {
    // 058: a blog post is routed only under its own language, so it is exempt from pairing.
    const routes = allRoutes().filter((r) => r.kind !== "legacyRedirect" && r.kind !== "blogPost");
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
      // + 4: Privacy / About / Contact / Terms (058-adsense-compliance).
      (1 + subjectCount + 1 + docCount + 1 + 1 + 4) * 2 +
      blogPostCount + // 058: one route per post, under its own language
      listGuides("en").length * 2 + // help guides, both languages
      
      (syllabusEntryCount + activityCount + expectedSubjectGradePageCount()) * 2;
    expect(routes).toHaveLength(expected);
  });

  it("produces exactly one legacyRedirect descriptor per distinct non-.html path except '/' (the SPA shell, not a legacy redirect)", () => {
    const routes = allRoutes();
    // someimprovements.md (#8) / 041-syllabus-grade-url-structure: a syllabusEntry/activity route's
    // (grade-scoped) path is a new URL with no bare-path predecessor to redirect from
    // via the generic bare-language mechanism (routes.ts's legacyRedirectRoutes excludes them) —
    // this invariant only covers the pre-existing directory-style paths. 047-flatten-subject-urls
    // (research.md Decision 4): the old flat syllabus/activity `.html` paths no longer get a
    // dedicated legacyRedirect descriptor at all (asserted separately below) — they contained the
    // removed `subjects` segment, so per FR-006 they must 404, not redirect.
    // Grade/tab pages (`/:id/:grade[/activity]`) are new URLs too, with no bare-path predecessor.
    const canonicalPaths = new Set(
      routes
        .filter(
          (r) =>
            r.kind !== "legacyRedirect" &&
            r.kind !== "blogPost" &&
            r.kind !== "guide" &&
            r.kind !== "subjectGrade" &&
            r.kind !== "syllabusEntry" &&
            r.kind !== "activity" &&
            !r.path.endsWith(".html"),
        )
        .map((r) => r.path),
    );
    // 058: old diary URLs get their own redirects (asserted in the blog-routes describe below).
    const bareLegacyRoutes = routes.filter(
      (r) => r.kind === "legacyRedirect" && !r.path.endsWith(".html") && !r.path.includes("/blog/"),
    );
    expect(bareLegacyRoutes).toHaveLength(canonicalPaths.size - 1);
    expect(bareLegacyRoutes.some((r) => r.path === "/")).toBe(false);
    const legacyPaths = bareLegacyRoutes.map((r) => r.path);
    expect(new Set(legacyPaths).size).toBe(legacyPaths.length);
    for (const route of bareLegacyRoutes) {
      expect(route.lang).toBe("en");
      expect(route.redirectTo).toBe(`/en${route.path}`);
    }
  });

  it("keeps the path after :lang identical across languages for the same logical page", () => {
    const routes = allRoutes().filter((r) => r.kind !== "legacyRedirect" && r.kind !== "blogPost");
    const enPaths = new Set(routes.filter((r) => r.lang === "en").map((r) => r.path));
    const frPaths = new Set(routes.filter((r) => r.lang === "fr").map((r) => r.path));
    expect(frPaths).toEqual(enPaths);
  });

  // 047-flatten-subject-urls (FR-008 — sitemap/hreflang generators produce only the new shape):
  // covers every route's own `path` and, for a `legacyRedirect`, its `redirectTo` target too.
  it("never generates a URL containing a subjects segment", () => {
    const routes = allRoutes();
    for (const route of routes) {
      expect(route.path, `route.path ${route.path}`).not.toMatch(/\/subjects(\/|$)/);
      if (route.redirectTo !== undefined) {
        expect(route.redirectTo, `route.redirectTo ${route.redirectTo}`).not.toMatch(/\/subjects(\/|$)/);
      }
    }
  });

  // someimprovements.md (#8): per-syllabus-entry and per-activity crawlable URLs.
  // 041-syllabus-grade-url-structure: syllabus paths now carry a grade segment, each with a
  // `grade` field and a matching legacyRedirect descriptor at the old flat path.
  describe("syllabusEntry routes", () => {
    it("produces one /mathematics/:grade/:topic/:skill-slug route per syllabus skill, K and G6 included (057)", () => {
      const routes = allRoutes().filter(
        (r) => r.kind === "syllabusEntry" && r.lang === "en" && r.path.startsWith("/mathematics/"),
      );
      expect(routes).toHaveLength(syllabus.skills.length);
      for (const skill of syllabus.skills) {
        expect(routes.some((r) => r.path === skillPath(skill)), `expected a route at ${skillPath(skill)}`).toBe(true);
      }
      expect(routes.some((r) => r.path.startsWith("/mathematics/k/"))).toBe(true);
      expect(routes.some((r) => r.path.startsWith("/mathematics/g6/"))).toBe(true);
    });

    it("gives every skill a distinct path without its id", () => {
      const paths = syllabus.skills.map(skillPath);
      expect(new Set(paths).size).toBe(paths.length);
      for (const skill of syllabus.skills) expect(skillPath(skill)).not.toContain(`/${skill.id.toLowerCase()}-`);
    });

    it("populates the grade field with the tier the label was sourced from", () => {
      const routes = allRoutes().filter(
        (r) => r.kind === "syllabusEntry" && r.lang === "en" && r.path.startsWith("/mathematics/"),
      );
      for (const tier of GRADE_TIERS) {
        const tierRoutes = routes.filter((r) =>
          new RegExp(`^/mathematics/${tier.toLowerCase()}/[^/]+/[^/]+$`).test(r.path),
        );
        expect(tierRoutes).toHaveLength(skillsAt(tier).length);
        for (const route of tierRoutes) {
          expect((route as { grade?: string }).grade).toBe(tier);
        }
      }
    });

    it("produces one /:id/:grade/syllabus/:slug.html route per label for a reference-only domain too", () => {
      const routes = allRoutes().filter(
        (r) => r.kind === "syllabusEntry" && r.lang === "en" && r.path.startsWith("/science/"),
      );
      const expectedCount = (["K", "G1", "G2", "G3", "G4", "G5", "G6"] as const).reduce(
        (sum, tier) => sum + (skillsFrameworkSkillsByDomain["science"]?.[tier]?.length ?? 0),
        0,
      );
      expect(routes).toHaveLength(expectedCount);
    });

    // 047-flatten-subject-urls (research.md Decision 4 / FR-006): the old grade-less flat syllabus
    // path contained the removed `subjects` segment, so it must not get a legacyRedirect descriptor
    // any more — any URL still shaped that way is left to 404, not redirect.
    it("no longer emits a legacyRedirect descriptor at the old subjects-shaped flat syllabus path", () => {
      const routes = allRoutes();
      const expectedLabels = skillsFrameworkSkillsByDomain["mathematics"]?.K ?? [];
      const takenSlugs = new Set<string>();
      for (const label of expectedLabels) {
        const slug = uniqueSlugFor(label, takenSlugs);
        const oldPath = `/subjects/mathematics/${slug}.html`;
        const legacy = routes.find((r) => r.kind === "legacyRedirect" && r.path === oldPath);
        expect(legacy, `expected no legacyRedirect at ${oldPath}`).toBeUndefined();
      }
    });

    it("never produces a path ending in .html for the /:id page itself (kind 'subject')", () => {
      const subjectRoutes = allRoutes().filter((r) => r.kind === "subject");
      expect(subjectRoutes.every((r) => !r.path.endsWith(".html"))).toBe(true);
    });

    // 041-syllabus-grade-url-structure (T017): pins that subjectRoutes()'s own output — the
    // `/:subjectId` overview page (047-flatten-subject-urls: no `subjects` segment) — is untouched
    // by this feature's grade-scoping of syllabus/activity routes: same count, same flat
    // (grade-less, extension-less) path shape, one per subject id per language, no legacyRedirect
    // siblings of its own.
    it("regression: /:subjectId overview route count and shape are unaffected by grade-scoped syllabus/activity routes", () => {
      const subjectRoutes = allRoutes().filter((r) => r.kind === "subject");
      const trackedIds = allSubjects.map((s) => s.id);
      const referenceIds = skillsFrameworkDomains.map((d) => d.domainKey).filter((id) => !trackedIds.includes(id));
      const expectedSubjectCount = new Set([...trackedIds, ...referenceIds]).size;

      expect(subjectRoutes).toHaveLength(expectedSubjectCount * 2); // en + fr
      for (const route of subjectRoutes) {
        expect(route.path).toMatch(/^\/[^/]+$/);
        expect(route.path.endsWith(".html")).toBe(false);
      }
      // No legacyRedirect descriptor targets a bare /:id path — subjectRoutes() paths have no
      // extension, so legacyRedirectRoutes()'s own bare-path mechanism (routes.ts) would ordinarily
      // cover them, same as before this feature; this just pins that grade-scoping syllabus/
      // activity didn't accidentally suppress or duplicate that.
      const subjectPaths = new Set(subjectRoutes.map((r) => r.path));
      const legacyForSubjects = allRoutes().filter(
        (r) => r.kind === "legacyRedirect" && subjectPaths.has(r.path),
      );
      expect(legacyForSubjects).toHaveLength(expectedSubjectCount); // one per id, "en" only
    });
  });

  describe("activity routes", () => {
    afterEach(() => {
      resetMathExercisesForTests();
    });

    // 057: an activity is placed under every syllabus skill that lists its exercise key as built.
    const builtKeys = new Map<string, (typeof syllabus.skills)[number][]>();
    for (const skill of syllabus.skills) {
      for (const link of skill.activities) {
        if (link.status !== "built" || link.exerciseKey === undefined) continue;
        const owners = builtKeys.get(link.exerciseKey) ?? [];
        if (!owners.includes(skill)) owners.push(skill);
        builtKeys.set(link.exerciseKey, owners);
      }
    }
    const exercise = (key: string) => ({ key, label: key, competencies: [] }) as unknown as (typeof prerenderMathExercises)[number];

    it("produces no activity routes when prerenderMathExercises is empty", () => {
      const routes = allRoutes().filter((r) => r.kind === "activity");
      expect(routes).toEqual([]);
    });

    it("produces one /mathematics/:grade/:topic/:skill/activities/:key route per exercise per skill, deduped by key", () => {
      const [key, owners] = [...builtKeys.entries()][0]!;
      prerenderMathExercises.push(exercise(key), exercise(key));

      const routes = allRoutes().filter((r) => r.kind === "activity" && r.lang === "en");

      expect(routes.map((r) => r.path).sort()).toEqual(
        owners.map((skill) => `${skillPath(skill)}/activities/${activityUrlSlug(key)}`).sort(),
      );
    });

    it("populates the grade field, one route per distinct skill an exercise is built for", () => {
      const [key, owners] = [...builtKeys.entries()].find(([, skills]) => skills.length > 1) ?? [...builtKeys.entries()][0]!;
      prerenderMathExercises.push(exercise(key));

      const routes = allRoutes().filter((r) => r.kind === "activity" && r.lang === "en");

      expect(routes.map((r) => (r as { grade?: string }).grade).sort()).toEqual(owners.map((skill) => skill.level).sort());
    });

    // 094: a standalone game is an ordinary activity page, titled per language, flagged as a game for the static body.
    it("gives a standalone game its own static pages, titled in each language and flagged as a game", () => {
      const [key] = [...builtKeys.entries()][0]!;
      prerenderMathExercises.push({
        key, label: "Station Master", competencies: [],
        game: { src: "/g.html", tier: 3, questionCount: 20, estimatedMinutes: 8, labels: { en: "Station Master", fr: "Chef de gare" } },
      } as unknown as (typeof prerenderMathExercises)[number]);

      const routes = allRoutes().filter((r) => r.kind === "activity") as unknown as { lang: string; itemLabel: string; game?: unknown }[];

      expect(routes.filter((r) => r.lang === "fr").every((r) => r.itemLabel === "Chef de gare")).toBe(true);
      expect(routes.filter((r) => r.lang === "en").every((r) => r.itemLabel === "Station Master")).toBe(true);
      expect(routes.every((r) => JSON.stringify(r.game) === JSON.stringify({ questions: 20, minutes: 8 }))).toBe(true);
      expect(routes.length).toBeGreaterThan(0);
    });

    it("gives an exercise no syllabus skill lists no activity page", () => {
      prerenderMathExercises.push(exercise("not-in-the-syllabus"));
      expect(allRoutes().filter((r) => r.kind === "activity")).toEqual([]);
    });

    // 047-flatten-subject-urls (research.md Decision 4 / FR-006): the old grade-less flat activity
    // path contained the removed `subjects` segment, so it must not get a legacyRedirect
    // descriptor any more — any URL still shaped that way is left to 404, not redirect.
    it("no longer emits a legacyRedirect at the old subjects-shaped flat activity path", () => {
      prerenderMathExercises.push(exercise("multi-grade"));

      const routes = allRoutes();
      const oldPath = "/subjects/mathematics/activities/multi-grade.html";
      const legacyRoutes = routes.filter((r) => r.kind === "legacyRedirect" && r.path === oldPath);

      expect(legacyRoutes).toHaveLength(0);
    });
  });
});
