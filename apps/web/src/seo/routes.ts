import type { Language } from "@learncoreskills/preferences";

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

/**
 * someimprovements.md (#8): one crawlable `/subjects/mathematics/activities/:slug.html` per real
 * Mathematics exercise (the only subject with any today) — sourced from `prerenderMathExercises`
 * (populated only during prerender; see content/prerenderMathExercises.ts), deduped by `key` since
 * the same exercise can back more than one syllabus row. Deliberately not grade-scoped: an
 * exercise's own applicable grades are a runtime `createSession(grade, …)` concern, not a fixed
 * property on `ExerciseDefinition` (subject-math's exercises.ts), and the app itself exposes one
 * button per activity per subject regardless of which grade surfaced it — so one canonical page per
 * activity, matching the URL shape someimprovements.md asked for (no grade segment).
 */
function activityRoutes(): RouteDescriptor[] {
  const seenKeys = new Set<string>();
  return prerenderMathExercises.flatMap((exercise) => {
    if (seenKeys.has(exercise.key)) return [];
    seenKeys.add(exercise.key);
    return syllabusItemPair(
      `/subjects/mathematics/activities/${exercise.key}.html`,
      "activity",
      "mathematics",
      exercise.label,
    );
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
