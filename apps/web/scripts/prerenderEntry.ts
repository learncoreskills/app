/**
 * The actual prerender logic, as a plain module — bundled by `prerender.ts` via Vite's build API
 * (so `import.meta.glob` in `src/content/*` resolves at bundle time, the same way it does for the
 * app's own `vite build`), then executed under plain Node. Kept separate from `prerender.ts`
 * itself so the bundling driver stays a thin, un-bundled Node script.
 */
import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { ensureBlogPostsLoaded, ensureNarrativeDocsLoadedForPrerender } from "../src/content/index.js";
import { ensureMathExercisesLoadedForPrerender } from "../src/content/prerenderMathExercises.js";
import { pageMetadataFor } from "../src/seo/pageMetadata.js";
import { allRoutes } from "../src/seo/routes.js";
import { buildRobotsTxt } from "../src/seo/robots.js";
import { buildSitemapXml, sitemapEntriesFrom } from "../src/seo/sitemap.js";
import type { PageMetadata, RouteDescriptor } from "../src/seo/types.js";

const SITE_ORIGIN = "https://learncoreskills.com";

/** 047-flatten-subject-urls (FR-009, research.md Decision 2): these top-level segments always
 *  out-rank `/:lang/:subjectId` in react-router's route scoring, so a subject registered under one
 *  of these ids would be silently unreachable at its own overview page. Checked at build time,
 *  where the subject registry is already enumerated to generate static pages, rather than at
 *  runtime. */
const RESERVED_SUBJECT_IDS = new Set(["docs", "blog", "parent"]);

/** Throws if any subject route's id collides with a reserved top-level segment (see
 *  `RESERVED_SUBJECT_IDS`). */
export function assertNoReservedSubjectIds(routes: RouteDescriptor[]): void {
  const subjectIds = new Set(
    routes.filter((r) => r.kind === "subject" && r.sourceId !== null).map((r) => r.sourceId as string),
  );
  for (const id of subjectIds) {
    if (RESERVED_SUBJECT_IDS.has(id)) {
      throw new Error(
        `prerender: subject id "${id}" collides with a reserved top-level route segment (${[...RESERVED_SUBJECT_IDS].join(", ")}) — rename the subject.`,
      );
    }
  }
}

function writeFile(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, "utf-8");
}

/** `/mathematics` -> `<distDir>/en/mathematics/index.html`; `/` -> `<distDir>/en/index.html`; a
 *  path already ending in `.html` (someimprovements.md #8's per-syllabus-entry/per-activity URLs,
 *  e.g. `/mathematics/count-to-1000.html`) is written at that exact filename instead of nested
 *  under its own `index.html` — it's already a concrete file path, not a directory to serve one
 *  from. */
function outputPathFor(distDir: string, lang: string, path: string): string {
  if (path.endsWith(".html")) {
    return join(distDir, lang, path);
  }
  const segment = path === "/" ? "" : path;
  return join(distDir, lang, segment, "index.html");
}

/** Output path for a `legacyRedirect` descriptor's own (bare, unprefixed) `path` — data-model.md
 *  "Derived value" / research.md Decision 1: a path ending in `.html` (041's old flat syllabus/
 *  activity URLs) is written as a literal file at that exact path — nesting it under a further
 *  `index.html` would create an unservable directory named `<slug>.html`. A path with no
 *  extension (today's existing bare-language-redirect case) keeps the current
 *  `<path>/index.html` behavior, unchanged. */
export function legacyOutputPathFor(distDir: string, path: string): string {
  if (path.endsWith(".html")) {
    return join(distDir, path);
  }
  return join(distDir, path === "/" ? "" : path, "index.html");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function headHtmlFor(metadata: PageMetadata): string {
  const jsonLd =
    metadata.structuredData !== null
      ? `\n    <script type="application/ld+json">${JSON.stringify(metadata.structuredData)}</script>`
      : "";

  const hreflangLinks = metadata.hreflangAlternates
    .map((alt) => `    <link rel="alternate" hreflang="${alt.lang}" href="${escapeHtml(alt.url)}" />`)
    .join("\n");

  return `    <title>${escapeHtml(metadata.title)}</title>
    <meta name="description" content="${escapeHtml(metadata.description)}" />
    <link rel="canonical" href="${escapeHtml(metadata.canonicalUrl)}" />
${hreflangLinks}
    <meta property="og:title" content="${escapeHtml(metadata.openGraph.title)}" />
    <meta property="og:description" content="${escapeHtml(metadata.openGraph.description)}" />
    <meta property="og:url" content="${escapeHtml(metadata.openGraph.url)}" />
    <meta property="og:image" content="${escapeHtml(metadata.openGraph.image)}" />
    <meta property="og:type" content="${metadata.openGraph.type}" />
    <meta name="twitter:card" content="${metadata.twitter.card}" />
    <meta name="twitter:title" content="${escapeHtml(metadata.twitter.title)}" />
    <meta name="twitter:description" content="${escapeHtml(metadata.twitter.description)}" />
    <meta name="twitter:image" content="${escapeHtml(metadata.twitter.image)}" />${jsonLd}`;
}

/** Real `<html><head>` (title, meta description, canonical, OG/Twitter, hreflang, JSON-LD)
 *  followed by the built `dist/index.html`'s `<body>` shell (research.md Decision 1 — the SPA's
 *  JS still boots and re-renders client-side on top). */
function pageHtmlFor(shellHtml: string, metadata: PageMetadata): string {
  const [beforeHead, afterHeadOpen] = splitOnce(shellHtml, "<head>");
  const [headContent, afterHead] = splitOnce(afterHeadOpen, "</head>");
  // Drop the shell's own static <title> — this page's derived title (below) replaces it, so the
  // final <head> has exactly one <title>, not two with the derived one merely appearing last.
  const headWithoutTitle = headContent.replace(/<title>.*?<\/title>\s*/s, "");
  return `${beforeHead}<head>\n${headWithoutTitle}\n${headHtmlFor(metadata)}\n  </head>${afterHead}`;
}

function splitOnce(source: string, marker: string): [string, string] {
  const index = source.indexOf(marker);
  if (index === -1) throw new Error(`prerender: expected to find "${marker}" in dist/index.html`);
  return [source.slice(0, index), source.slice(index + marker.length)];
}

/** A static meta-refresh redirect page pointing at `targetUrl` (research.md Decision 1):
 *  resolves for anyone with an old link, while `rel="canonical"` tells search engines the target
 *  URL is authoritative — both needed because a crawler fetching the static file never executes
 *  the live SPA's `<Navigate>` component. `targetUrl` is the caller's responsibility to compute
 *  (041-syllabus-grade-url-structure: no longer assumes "add `/en`" — callers pass their own
 *  fully-formed target, e.g. `/en${path}` for the bare-language case, `redirectTo` for the
 *  syllabus/activity legacy case). */
export function redirectHtmlFor(targetUrl: string): string {
  const canonicalUrl = `${SITE_ORIGIN}${targetUrl}`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="refresh" content="0;url=${targetUrl}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <title>Redirecting…</title>
  </head>
  <body>
    <p>Redirecting to <a href="${escapeHtml(targetUrl)}">${escapeHtml(targetUrl)}</a>.</p>
  </body>
</html>
`;
}

export async function runPrerender(distDir: string): Promise<void> {
  const shellPath = join(distDir, "index.html");
  if (!existsSync(shellPath)) {
    throw new Error(`prerender: ${shellPath} not found — run vite build first`);
  }
  const shellHtml = readFileSync(shellPath, "utf-8");

  // 029-independent-deployment (US3, Decision 6): blog content is no longer inlined at build
  // time — fetch the deployed distrib/blog/index.json so sitemap.xml/robots.txt and every blog
  // post's prerendered <head> (title/description/OG/JSON-LD) reflect real posts. A fetch failure
  // here (e.g. blog's own deploy hasn't landed yet, or is mid-rollout) resolves to zero blog
  // routes rather than failing this build — consistent with contracts/content-index-contract.md
  // §3's "unavailable, don't crash" — app's own deploy stays independent of blog's (Decision 5).
  await ensureBlogPostsLoaded(SITE_ORIGIN);
  // 029-independent-deployment (US4, Decision 6): product/architecture docs are likewise no
  // longer inlined at build time — fetch the deployed distrib/docs/index.json so sitemap.xml/
  // robots.txt and every doc's prerendered <head> reflect real content. A fetch failure here
  // resolves to just the (still build-time) spec entries rather than failing this build, same
  // "unavailable, don't crash" contract as blog above.
  await ensureNarrativeDocsLoadedForPrerender(SITE_ORIGIN);
  // someimprovements.md (#8): mathematics's real exercise list, needed by seo/routes.ts's
  // activityRoutes() — same "fetch the deployed content before generating routes" shape as blog
  // above; a fetch failure resolves to zero activity routes rather than failing this build
  // (content/loadMathExercisesForPrerender.ts).
  await ensureMathExercisesLoadedForPrerender(SITE_ORIGIN);

  const routes = allRoutes();
  assertNoReservedSubjectIds(routes);
  const canonicalRoutes = routes.filter(
    (r): r is RouteDescriptor & { kind: Exclude<RouteDescriptor["kind"], "legacyRedirect"> } =>
      r.kind !== "legacyRedirect",
  );
  const legacyRoutes = routes.filter((r) => r.kind === "legacyRedirect");

  for (const route of canonicalRoutes) {
    const metadata = pageMetadataFor(route);
    const html = pageHtmlFor(shellHtml, metadata);
    writeFile(outputPathFor(distDir, route.lang, route.path), html);
  }

  for (const route of legacyRoutes) {
    if (route.redirectTo === undefined) {
      throw new Error(`prerender: legacyRedirect route "${route.path}" is missing redirectTo`);
    }
    writeFile(
      legacyOutputPathFor(distDir, route.path),
      redirectHtmlFor(route.redirectTo),
    );
  }

  const sitemapEntries = sitemapEntriesFrom(routes);
  writeFile(join(distDir, "sitemap.xml"), buildSitemapXml(sitemapEntries));
  writeFile(join(distDir, "robots.txt"), buildRobotsTxt(`${SITE_ORIGIN}/sitemap.xml`));

  // dist/index.html -> dist/404.html (GitHub Pages SPA fallback) is copied by a separate CI step
  // (.github/workflows/ci-cd.yml, after `npm run build`), unchanged by this feature — not
  // duplicated here.
}
