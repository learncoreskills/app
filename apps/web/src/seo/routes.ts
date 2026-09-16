import type { Language } from "@learncoreskills/preferences";

import { blogPosts, documentationEntries } from "../content/index.js";
import { allSubjects } from "../domain/curriculum/curriculum.js";
import { skillsFrameworkDomains } from "../domain/curriculum/skillsFramework.js";
import type { RouteDescriptor } from "./types.js";

const LANGUAGES: Language[] = ["en", "fr"];

/** One `RouteDescriptor` per language for the same logical page (data-model.md validation rule:
 *  every route MUST have both an "en" and an "fr" entry). */
function pair(
  path: string,
  kind: Exclude<RouteDescriptor["kind"], "legacyRedirect">,
  sourceId: string | null,
): RouteDescriptor[] {
  return LANGUAGES.map((lang) => ({ path, lang, kind, sourceId }));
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
 *  shell file. */
function legacyRedirectRoutes(canonical: RouteDescriptor[]): RouteDescriptor[] {
  const seen = new Map<string, RouteDescriptor>();
  for (const route of canonical) {
    if (route.path !== "/" && !seen.has(route.path)) {
      seen.set(route.path, route);
    }
  }
  return [...seen.values()].map((route) => ({
    path: route.path,
    lang: "en",
    kind: "legacyRedirect",
    sourceId: route.sourceId,
  }));
}

/** Every crawlable route this build knows about, both languages, plus the bare-path legacy
 *  redirect list — derived entirely from existing content sources, never a hand-maintained list
 *  (research.md Decision 2). */
export function allRoutes(): RouteDescriptor[] {
  const canonical = [
    ...homeAndParentRoutes(),
    ...subjectRoutes(),
    ...docsRoutes(),
    ...blogRoutes(),
  ];
  return [...canonical, ...legacyRedirectRoutes(canonical)];
}
