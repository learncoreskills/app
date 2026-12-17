import type { Language } from "@learncoreskills/preferences";
import type { Competency } from "@learncoreskills/competency-model";

import { blogPosts, documentationEntries } from "../content/index.js";
import { listGuides } from "../content/loadGuides.js";
import { LEGAL_PAGE_IDS } from "../content/loadLegal.js";
import { prerenderMathExercises } from "../content/prerenderMathExercises.js";
import { allSubjects } from "../domain/curriculum/curriculum.js";
import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "../domain/curriculum/skillsFrameworkSkills.js";
import { skillUrlSlug, subjectActivityPath, subjectSectionPath, subjectSkillPath } from "../domain/curriculum/subjectPaths.js";
import { activityUrlSlug, uniqueSlugFor, urlSlugForRow } from "../domain/curriculum/subjectSyllabus.js";
import { mathSkillGroupForBullet } from "../domain/curriculum/skillGroups.js";
import { hasDetailedSyllabus, skillsBackedBy, syllabusSkillsForTier } from "../domain/curriculum/syllabusSkills.js";
import { mathTopicIdForBullet, mathTopicIdsForTier } from "../domain/curriculum/topics.js";
import type { RouteDescriptor, SubjectGradeRouteDescriptor, SyllabusItemRouteDescriptor } from "./types.js";

const LANGUAGES: Language[] = ["en", "fr"];
const GRADE_TIERS: SkillsFrameworkTier[] = ["K", "G1", "G2", "G3", "G4", "G5", "G6"];

/** One `RouteDescriptor` per language for the same logical page (data-model.md validation rule:
 *  every route MUST have both an "en" and an "fr" entry). */
function pair(
  path: string,
  kind: Exclude<RouteDescriptor["kind"], "legacyRedirect" | "syllabusEntry" | "activity" | "subjectGrade">,
  sourceId: string | null,
): RouteDescriptor[] {
  return LANGUAGES.map((lang) => ({ path, lang, kind, sourceId }));
}

/** Same as `pair`, for the two kinds that need `subjectId`/`itemLabel`/`grade` alongside `path`. */
function syllabusItemPair(
  path: string,
  kind: "syllabusEntry" | "activity",
  subjectId: string,
  itemLabel: string,
  grade: SkillsFrameworkTier,
  skillId?: string,
  game?: { questions: number; minutes?: number; labels: Record<"en" | "fr", string> },
): SyllabusItemRouteDescriptor[] {
  return LANGUAGES.map((lang) => ({
    path, lang, kind, sourceId: path, subjectId, grade,
    itemLabel: game?.labels[lang as "en" | "fr"] ?? itemLabel,
    ...(skillId !== undefined ? { skillId } : {}),
    ...(game !== undefined ? { game: { questions: game.questions, ...(game.minutes !== undefined && { minutes: game.minutes }) } } : {}),
  }));
}

function homeAndParentRoutes(): RouteDescriptor[] {
  return [...pair("/", "home", null), ...pair("/parent", "parent", null)];
}

/** Subject routes cover both tracked (Mathematics, from `curriculum.ts`) and reference-only
 *  skills-framework domains (from `skillsFramework.ts`) — spec's User Story 1 "every subject's
 *  page" includes both. A tracked subject takes precedence over a same-id reference domain (e.g.
 *  "mathematics" exists in both lists) — same precedence as `resolveSubjectPage` — so each id
 *  produces exactly one route pair, never two competing for the same path. */
function subjectRoutes(): RouteDescriptor[] {
  const trackedIds = allSubjects.map((s) => s.id);
  const referenceIds = skillsFrameworkDomains
    .map((d) => d.domainKey)
    .filter((id) => !trackedIds.includes(id));
  const allIds = [...trackedIds, ...referenceIds];
  return allIds.flatMap((id) => pair(`/${id}`, "subject", id));
}

/** One `/:id/:grade` (Syllabus tab) and one `/:id/:grade/activity` (Activity tab) page per subject
 *  and grade that has syllabus content, so changing grade/tab changes the URL and survives a
 *  refresh. The bare `/:id` page stays, and redirects client-side to the default grade. */
function subjectGradeRoutes(): RouteDescriptor[] {
  const trackedIds = allSubjects.map((s) => s.id);
  const referenceIds = skillsFrameworkDomains.map((d) => d.domainKey).filter((id) => !trackedIds.includes(id));
  return [...trackedIds, ...referenceIds].flatMap((subjectId) => {
    const byTier = skillsFrameworkSkillsByDomain[subjectId];
    if (byTier === undefined) return [];
    return GRADE_TIERS.filter((tier) => (byTier[tier]?.length ?? 0) > 0).flatMap((tier) => {
      // Mathematics (once its topics are known): the grade overview plus a Syllabus and an
      // Activity page per topic present at that grade. Everything else: one Syllabus and one
      // Activity page per grade.
      const topics = subjectId === "mathematics" ? mathTopicIdsForTier(tier) : [];
      const pages: { topic: string | undefined; tab: "syllabus" | "activity" }[] =
        topics.length > 0
          ? [
              { topic: undefined, tab: "syllabus" },
              ...topics.flatMap((topic) => [
                { topic, tab: "syllabus" as const },
                { topic, tab: "activity" as const },
              ]),
            ]
          : [
              { topic: undefined, tab: "syllabus" },
              { topic: undefined, tab: "activity" },
            ];
      return pages.flatMap(({ topic, tab }) =>
        LANGUAGES.map(
          (lang): SubjectGradeRouteDescriptor => ({
            path: subjectSectionPath(subjectId, tier, topic, tab),
            lang,
            kind: "subjectGrade",
            sourceId: subjectId,
            subjectId,
            grade: tier,
            tab,
            ...(topic !== undefined ? { topic } : {}),
          }),
        ),
      );
    });
  });
}

/**
 * someimprovements.md (#8): one crawlable `/:id/:grade/syllabus/:slug.html` per syllabus row,
 * every subject and grade — sourced from `skillsFrameworkSkillsByDomain`, the same static
 * reference list every subject's Syllabus tab already renders from (025-subject-syllabus-pages),
 * including Mathematics: every Mathematics row (tracked or reference) corresponds 1:1 to one
 * bullet there (parity amendment, FR-004/SC-002), so this needs no live subject-math data — unlike
 * activities, a syllabus row's existence, label and slug never depend on which competencies are
 * actually tracked, only on which framework bullet it renders.
 * 041-syllabus-grade-url-structure: the path carries an explicit grade segment (previously
 * grade-less). 047-flatten-subject-urls: the old grade-less flat path is no longer given a
 * `legacyRedirect` descriptor — it contained the now-removed `subjects` segment, and per FR-006
 * any URL containing that segment must 404, not redirect (research.md Decision 4).
 */
function syllabusEntryRoutes(): RouteDescriptor[] {
  const trackedIds = allSubjects.map((s) => s.id);
  const referenceIds = skillsFrameworkDomains.map((d) => d.domainKey).filter((id) => !trackedIds.includes(id));
  const allIds = [...trackedIds, ...referenceIds];

  return allIds.flatMap((subjectId) => {
    const byTier = skillsFrameworkSkillsByDomain[subjectId];
    if (byTier === undefined) return [];

    return GRADE_TIERS.flatMap((tier) => {
      // 057: Mathematics pages come from the detailed syllabus (one per skill, under its topic).
      if (subjectId === "mathematics" && hasDetailedSyllabus()) {
        return syllabusSkillsForTier(tier).flatMap((skill) =>
          syllabusItemPair(
            subjectSkillPath(subjectId, tier, skill.topic, skillUrlSlug(skill)),
            "syllabusEntry",
            subjectId,
            skill.title.en,
            tier,
            skill.id,
          ),
        );
      }
      const labels = byTier[tier] ?? [];
      const takenSlugs = new Set<string>();
      const emittedGroups = new Set<string>();
      return labels.flatMap((label, index) => {
        const group = subjectId === "mathematics" ? mathSkillGroupForBullet(tier, index) : undefined;
        if (group !== undefined) {
          // A merged skill (skillGroups.ts) gets one page, under the group's slug.
          if (emittedGroups.has(group.slug)) return [];
          emittedGroups.add(group.slug);
        }
        const slug = group?.slug ?? uniqueSlugFor(label, takenSlugs);
        const topic = subjectId === "mathematics" ? mathTopicIdForBullet(tier, index) : undefined;
        // Mathematics skills live under their topic; a bullet no topic owns has no page.
        if (subjectId === "mathematics" && topic === undefined) return [];
        const newPath = subjectSkillPath(subjectId, tier, topic, slug);
        return syllabusItemPair(newPath, "syllabusEntry", subjectId, label, tier);
      });
    });
  });
}

/** `Competency.targetGrade` ("P" | "K" | 1-6) to this codebase's `SkillsFrameworkTier` URL vocabulary —
 *  same mapping `HomeIntro.tsx`'s `gradeLabelKey` already uses (research.md Decision 2: no second,
 *  parallel grade-naming scheme). */
function tierForTargetGrade(targetGrade: Competency["targetGrade"]): SkillsFrameworkTier {
  return targetGrade === "P" || targetGrade === "K" ? "K" : (`G${targetGrade}` as SkillsFrameworkTier);
}

/**
 * someimprovements.md (#8) / 041-syllabus-grade-url-structure: one crawlable
 * `/mathematics/:grade/activity/:slug.html` per real Mathematics exercise (the only subject with
 * any today) per grade it applies at — sourced from `prerenderMathExercises` (populated only
 * during prerender; see content/prerenderMathExercises.ts), deduped by `key`+`grade` since the
 * same exercise can back more than one syllabus row/grade.
 * `ExerciseDefinition` carries no direct "applicable grades" field, but each of its `competencies`
 * already carries a `targetGrade` (the grade that competency's syllabus row lives at) — the same
 * source `syllabus.ts`'s `activitiesForRow` uses to link an exercise to a syllabus row, and the
 * same source GradePicker-adjacent UI (`HomeIntro.tsx`) uses to label a competency's grade. This
 * feature makes that existing "which grades is this exercise applicable at" concern a build-time
 * one too: the exercise's applicable grades are the distinct `targetGrade`s across its
 * `competencies`, not a runtime-only concern as before.
 * 047-flatten-subject-urls: the old grade-less flat activity path is no longer given a
 * `legacyRedirect` descriptor, for the same reason as `syllabusEntryRoutes` above.
 */
function activityRoutes(): RouteDescriptor[] {
  const seenKeys = new Set<string>();
  return prerenderMathExercises.flatMap((exercise) => {
    if (seenKeys.has(exercise.key)) return [];
    seenKeys.add(exercise.key);

    // One page per (grade, topic, skill) the exercise backs: a competency's `frameworkSkillId`
    // (`mathematics.<tier>.<index>`) names its syllabus bullet, whose reference id gives the topic,
    // and the competency id gives the skill slug. A competency with no resolvable topic (module
    // without reference ids) has no place in the topic-nested URL space and gets no page.
    const placements = new Map<string, { tier: SkillsFrameworkTier; topic: string; skill: string }>();
    // 057: with the detailed syllabus, an activity lives under every skill that lists it as built.
    for (const skill of hasDetailedSyllabus() ? skillsBackedBy(exercise.key) : []) {
      const skillSlug = skillUrlSlug(skill);
      placements.set(`${skill.level}/${skill.topic}/${skillSlug}`, { tier: skill.level, topic: skill.topic, skill: skillSlug });
    }
    for (const competency of hasDetailedSyllabus() ? [] : exercise.competencies) {
      const match = /^mathematics\.(K|G[1-6])\.(\d+)$/.exec(competency.frameworkSkillId ?? "");
      const tier = match !== null ? (match[1] as SkillsFrameworkTier) : tierForTargetGrade(competency.targetGrade);
      const topic = match !== null ? mathTopicIdForBullet(tier, Number(match[2])) : undefined;
      if (topic === undefined) continue;
      const group = match !== null ? mathSkillGroupForBullet(tier, Number(match[2])) : undefined;
      const skill = group?.slug ?? urlSlugForRow({ id: competency.id });
      placements.set(`${tier}/${topic}/${skill}`, { tier, topic, skill });
    }
    return [...placements.values()]
      .sort((x, y) => GRADE_TIERS.indexOf(x.tier) - GRADE_TIERS.indexOf(y.tier))
      .flatMap(({ tier, topic, skill }) =>
        syllabusItemPair(
          subjectActivityPath("mathematics", tier, topic, skill, activityUrlSlug(exercise.key)),
          "activity",
          "mathematics",
          exercise.label,
          tier,
          undefined,
          exercise.game !== undefined
            ? { questions: exercise.game.questionCount, ...(exercise.game.estimatedMinutes !== undefined && { minutes: exercise.game.estimatedMinutes }), labels: exercise.game.labels }
            : undefined,
        ),
      );
  });
}

/** 058-adsense-compliance: Privacy / About / Contact (build-time content, both languages). */
function legalRoutes(): RouteDescriptor[] {
  return LEGAL_PAGE_IDS.flatMap((id) => pair(`/${id}`, "legal", id));
}

function docsRoutes(): RouteDescriptor[] {
  const guideSlugs = new Set(listGuides("en").map((g) => g.slug));
  return [
    ...pair("/docs", "docsIndex", null),
    // Help guides are public, indexable pages (058 FR-020/FR-021); the internal documents below stay
    // reachable by URL but are noindex and out of the sitemap (thinPages.ts).
    ...listGuides("en").flatMap((guide) => pair(`/docs/${guide.slug}`, "guide", guide.slug)),
    ...documentationEntries
      .filter((entry) => !guideSlugs.has(entry.id))
      .flatMap((entry) => pair(`/docs/${entry.id}`, "doc", entry.id)),
  ];
}

/** Diary posts published before 058 used the bare slug as id and were served (as the same English
 *  text) under both `/en/blog/<slug>` and `/fr/blog/<slug>`. */
const LEGACY_NEWS_BEFORE = "2026-10-08";

function blogRoutes(): RouteDescriptor[] {
  return [
    ...pair("/blog", "blogIndex", null),
    // A post has exactly one route, under its own language (contracts/article-and-index.md §3).
    ...blogPosts.map((post): RouteDescriptor => ({ path: `/blog/${post.id}`, lang: post.lang, kind: "blogPost", sourceId: post.id })),
  ];
}

/** Old diary URLs keep working: bare, `/en` and `/fr` forms of `<slug>` redirect to the English
 *  page under its new id (the French one must not keep duplicate English text under a French URL). */
function legacyBlogRedirects(): RouteDescriptor[] {
  return blogPosts
    .filter((post) => post.kind === "news" && post.lang === "en" && post.date < LEGACY_NEWS_BEFORE)
    .flatMap((post) =>
      [`/blog/${post.slug}`, `/en/blog/${post.slug}`, `/fr/blog/${post.slug}`].map(
        (path): RouteDescriptor => ({
          path,
          lang: "en",
          kind: "legacyRedirect",
          sourceId: post.id,
          redirectTo: `/en/blog/${post.id}`,
        }),
      ),
    );
}

/** One `legacyRedirect`-kind descriptor per distinct `path` produced above (research.md
 *  Decision 3 / FR-012 / SC-005) — language-agnostic, the redirect always targets "en". Consumed
 *  only by the prerender script's redirect-page writer, never by `sitemapEntriesFrom` or by
 *  `pageMetadataFor` in its normal per-language form. Excludes `path === "/"` — the bare site root
 *  is `dist/index.html`, the actual SPA shell (which itself redirects client-side to `/en/`), not
 *  a legacy path needing its own separate redirect page; giving it one here would overwrite that
 *  shell file. Also excludes any `.html`-suffixed path (someimprovements.md #8's per-syllabus-
 *  entry/per-activity URLs): those are new URLs introduced directly under `/:lang/...` with no
 *  bare-path predecessor to redirect from, and the writer below assumes a directory-style path
 *  (`<path>/index.html`) — appending that to an already-concrete `.html` filename would produce a
 *  nonsensical nested path. */
function legacyRedirectRoutes(canonical: RouteDescriptor[]): RouteDescriptor[] {
  const seen = new Map<string, RouteDescriptor>();
  for (const route of canonical) {
    if (
      route.path !== "/" &&
      !route.path.endsWith(".html") &&
      route.kind !== "subjectGrade" &&
      route.kind !== "syllabusEntry" &&
      route.kind !== "activity" &&
      route.kind !== "blogPost" &&
      route.kind !== "guide" &&
      !seen.has(route.path)
    ) {
      seen.set(route.path, route);
    }
  }
  return [...seen.values()].map((route) => ({
    path: route.path,
    lang: "en",
    kind: "legacyRedirect",
    sourceId: route.sourceId,
    redirectTo: `/en${route.path === "/" ? "" : route.path}`,
  }));
}

/** Every crawlable route this build knows about, both languages, plus the bare-path legacy
 *  redirect list — derived entirely from existing content sources, never a hand-maintained list
 *  (research.md Decision 2). */
export function allRoutes(): RouteDescriptor[] {
  const canonical = [
    ...homeAndParentRoutes(),
    ...legalRoutes(),
    ...subjectRoutes(),
    ...subjectGradeRoutes(),
    ...syllabusEntryRoutes(),
    ...activityRoutes(),
    ...docsRoutes(),
    ...blogRoutes(),
  ];
  return [...canonical, ...legacyRedirectRoutes(canonical), ...legacyBlogRedirects()];
}
