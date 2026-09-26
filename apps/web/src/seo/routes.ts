import type { Language } from "@learncoreskills/preferences";
import type { Competency } from "@learncoreskills/competency-model";

import { blogPosts, documentationEntries } from "../content/index.js";
import { prerenderMathExercises } from "../content/prerenderMathExercises.js";
import { allSubjects } from "../domain/curriculum/curriculum.js";
import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "../domain/curriculum/skillsFrameworkSkills.js";
import { uniqueSlugFor } from "../domain/curriculum/subjectSyllabus.js";
import type { RouteDescriptor, SyllabusItemRouteDescriptor } from "./types.js";

const LANGUAGES: Language[] = ["en", "fr"];
const GRADE_TIERS: SkillsFrameworkTier[] = ["P", "G1", "G2", "G3", "G4", "G5"];

/** One `RouteDescriptor` per language for the same logical page (data-model.md validation rule:
 *  every route MUST have both an "en" and an "fr" entry). */
function pair(
  path: string,
  kind: Exclude<RouteDescriptor["kind"], "legacyRedirect" | "syllabusEntry" | "activity">,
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
): SyllabusItemRouteDescriptor[] {
  return LANGUAGES.map((lang) => ({ path, lang, kind, sourceId: path, subjectId, itemLabel, grade }));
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
  return allIds.flatMap((id) => pair(`/subjects/${id}`, "subject", id));
}

/**
 * someimprovements.md (#8): one crawlable `/subjects/:id/:grade/syllabus/:slug.html` per syllabus
 * row, every subject and grade — sourced from `skillsFrameworkSkillsByDomain`, the same static
 * reference list every subject's Syllabus tab already renders from (025-subject-syllabus-pages),
 * including Mathematics: every Mathematics row (tracked or reference) corresponds 1:1 to one
 * bullet there (parity amendment, FR-004/SC-002), so this needs no live subject-math data — unlike
 * activities, a syllabus row's existence, label and slug never depend on which competencies are
 * actually tracked, only on which framework bullet it renders.
 * 041-syllabus-grade-url-structure: the path now carries an explicit grade segment (previously
 * grade-less — the same slug/label could be reachable at only one flat URL regardless of tier);
 * each new canonical descriptor is paired with a `legacyRedirect` descriptor at the old flat path
 * (`legacySyllabusRedirects`) so previously-published links keep resolving (research.md
 * Decision 1/3).
 */
function syllabusEntryRoutes(): RouteDescriptor[] {
  const trackedIds = allSubjects.map((s) => s.id);
  const referenceIds = skillsFrameworkDomains.map((d) => d.domainKey).filter((id) => !trackedIds.includes(id));
  const allIds = [...trackedIds, ...referenceIds];

  return allIds.flatMap((subjectId) => {
    const byTier = skillsFrameworkSkillsByDomain[subjectId];
    if (byTier === undefined) return [];

    return GRADE_TIERS.flatMap((tier) => {
      const labels = byTier[tier] ?? [];
      const takenSlugs = new Set<string>();
      return labels.flatMap((label) => {
        const slug = uniqueSlugFor(label, takenSlugs);
        const newPath = `/subjects/${subjectId}/${tier}/syllabus/${slug}.html`;
        const oldPath = `/subjects/${subjectId}/${slug}.html`;
        return [
          ...syllabusItemPair(newPath, "syllabusEntry", subjectId, label, tier),
          ...legacySyllabusOrActivityRedirects(oldPath, newPath),
        ];
      });
    });
  });
}

/** One `legacyRedirect`-kind descriptor per language pointing the OLD flat syllabus/activity path
 *  at its new grade-scoped replacement (research.md Decision 1/3, data-model.md `redirectTo`).
 *  Unlike `legacyRedirectRoutes` below (bare-path -> `/en`-prefixed same path), these two paths
 *  differ in shape entirely, so the target must be precomputed and stored per descriptor rather
 *  than derived by the generic bare-language redirect logic. Mirrors `pair`'s per-language
 *  fan-out. */
function legacySyllabusOrActivityRedirects(oldPath: string, newPath: string): RouteDescriptor[] {
  return LANGUAGES.map((lang) => ({
    path: oldPath,
    lang,
    kind: "legacyRedirect",
    sourceId: oldPath,
    redirectTo: `/${lang}${newPath}`,
  }));
}

/** `Competency.targetGrade` ("P" | 1-5) to this codebase's `SkillsFrameworkTier` URL vocabulary —
 *  same mapping `HomeIntro.tsx`'s `gradeLabelKey` already uses (research.md Decision 2: no second,
 *  parallel grade-naming scheme). */
function tierForTargetGrade(targetGrade: Competency["targetGrade"]): SkillsFrameworkTier {
  return targetGrade === "P" ? "P" : (`G${targetGrade}` as SkillsFrameworkTier);
}

/**
 * someimprovements.md (#8) / 041-syllabus-grade-url-structure: one crawlable
 * `/subjects/mathematics/:grade/activity/:slug.html` per real Mathematics exercise (the only
 * subject with any today) per grade it applies at — sourced from `prerenderMathExercises`
 * (populated only during prerender; see content/prerenderMathExercises.ts), deduped by
 * `key`+`grade` since the same exercise can back more than one syllabus row/grade.
 * `ExerciseDefinition` carries no direct "applicable grades" field, but each of its `competencies`
 * already carries a `targetGrade` (the grade that competency's syllabus row lives at) — the same
 * source `syllabus.ts`'s `activitiesForRow` uses to link an exercise to a syllabus row, and the
 * same source GradePicker-adjacent UI (`HomeIntro.tsx`) uses to label a competency's grade. This
 * feature makes that existing "which grades is this exercise applicable at" concern a build-time
 * one too: the exercise's applicable grades are the distinct `targetGrade`s across its
 * `competencies`, not a runtime-only concern as before.
 */
function activityRoutes(): RouteDescriptor[] {
  const seenKeys = new Set<string>();
  return prerenderMathExercises.flatMap((exercise) => {
    if (seenKeys.has(exercise.key)) return [];
    seenKeys.add(exercise.key);

    const tiers = [...new Set(exercise.competencies.map((c) => tierForTargetGrade(c.targetGrade)))].sort(
      (a, b) => GRADE_TIERS.indexOf(a) - GRADE_TIERS.indexOf(b),
    );
    const canonicalRoutes = tiers.flatMap((tier) =>
      syllabusItemPair(
        `/subjects/mathematics/${tier}/activity/${exercise.key}.html`,
        "activity",
        "mathematics",
        exercise.label,
        tier,
      ),
    );

    // Tie-break for the OLD flat URL's single redirect target when an activity is applicable at
    // more than one grade: the lowest applicable tier (GRADE_TIERS order, "P" first) — the spec
    // doesn't mandate a specific choice, and "earliest grade a child meets this activity" is the
    // most natural default landing page (research.md Decision 1/3).
    const lowestTier = tiers[0];
    const oldPath = `/subjects/mathematics/activities/${exercise.key}.html`;
    const newPath = `/subjects/mathematics/${lowestTier}/activity/${exercise.key}.html`;
    return [...canonicalRoutes, ...legacySyllabusOrActivityRedirects(oldPath, newPath)];
  });
}

function docsRoutes(): RouteDescriptor[] {
  return [
    ...pair("/docs", "docsIndex", null),
    ...documentationEntries.flatMap((entry) => pair(`/docs/${entry.id}`, "doc", entry.id)),
  ];
}

function blogRoutes(): RouteDescriptor[] {
  return [
    ...pair("/blog", "blogIndex", null),
    ...blogPosts.flatMap((post) => pair(`/blog/${post.id}`, "blogPost", post.id)),
  ];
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
    if (route.path !== "/" && !route.path.endsWith(".html") && !seen.has(route.path)) {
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
    ...subjectRoutes(),
    ...syllabusEntryRoutes(),
    ...activityRoutes(),
    ...docsRoutes(),
    ...blogRoutes(),
  ];
  return [...canonical, ...legacyRedirectRoutes(canonical)];
}
