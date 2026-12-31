import { blogPosts } from "../content/index.js";
import { counterpart } from "../content/loadBlog.js";
import { isIndexable } from "./thinPages.js";
import type { RouteDescriptor, SitemapEntry } from "./types.js";

const SITE_ORIGIN = "https://imki.org";

declare const __BUILD_DATE__: string;

/** `YYYYMMDD` (the existing Vite define) -> `YYYY-MM-DD`. */
function buildDateIso(): string {
  const raw = __BUILD_DATE__;
  return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
}

/** Same computation as `pageMetadataFor`'s `canonicalUrl` (contracts/page-metadata.contract.md
 *  §3) so the two values never drift apart — `sitemap.ts` and `pageMetadata.ts` both call this
 *  same shape of logic against the same route. */
function canonicalUrlFor(route: RouteDescriptor): string {
  return `${SITE_ORIGIN}/${route.lang}${route.path === "/" ? "" : route.path}`;
}

function lastmodFor(route: RouteDescriptor): string | null {
  if (route.kind === "blogPost" && route.sourceId !== null) {
    const post = blogPosts.find((p) => p.id === route.sourceId);
    if (post !== undefined) return post.date;
  }
  return buildDateIso();
}

/** One `SitemapEntry` per non-`legacyRedirect` `RouteDescriptor` (FR-015 / data-model.md's
 *  `SitemapEntry` validation rule: bare/legacy redirect routes are never listed). */
export function sitemapEntriesFrom(routes: RouteDescriptor[]): SitemapEntry[] {
  return routes
    // Redirects, internal spec documents and thin generated pages are never listed (FR-020).
    .filter((route) => route.kind !== "legacyRedirect" && isIndexable(route))
    .map((route): SitemapEntry => ({
      loc: canonicalUrlFor(route),
      lang: route.lang,
      lastmod: lastmodFor(route),
      ...alternatesFor(route),
    }));
}

/** hreflang group for a blog post: only true counterparts (same slug, other language) plus
 *  x-default = the English version (contracts/article-and-index.md §3). */
function alternatesFor(route: RouteDescriptor): Pick<SitemapEntry, "alternates"> {
  if (route.kind !== "blogPost") return {};
  const post = blogPosts.find((p) => p.id === route.sourceId);
  if (post === undefined) return {};
  const other = counterpart(post, blogPosts);
  const locOf = (p: { id: string; lang: string }): string => `${SITE_ORIGIN}/${p.lang}/blog/${p.id}`;
  if (other === undefined) return { alternates: [] };
  const english = post.lang === "en" ? post : other;
  return {
    alternates: [
      { lang: post.lang, loc: locOf(post) },
      { lang: other.lang, loc: locOf(other) },
      { lang: "x-default", loc: locOf(english) },
    ],
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Groups sitemap entries whose `loc` differs only by language segment, for hreflang cross-links
 *  (contract §4: `path` after the language segment is identical across languages, per
 *  routes.test.ts's invariant, so stripping the leading `/{lang}` segment is a valid group key). */
function groupKey(loc: string): string {
  return loc.replace(new RegExp(`^${SITE_ORIGIN}/(en|fr)`), "");
}

/** Valid, parseable `<urlset>` XML with the `xhtml` namespace declared, one `<url>` per entry,
 *  including `<xhtml:link rel="alternate" hreflang="...">` per language variant of that logical
 *  page (including itself, per sitemap-hreflang convention) — contracts/sitemap-robots.contract.md
 *  §4. */
export function buildSitemapXml(entries: SitemapEntry[]): string {
  const groups = new Map<string, SitemapEntry[]>();
  for (const entry of entries) {
    const key = groupKey(entry.loc);
    const group = groups.get(key) ?? [];
    group.push(entry);
    groups.set(key, group);
  }

  const urlBlocks = entries.map((entry) => {
    const siblings = groups.get(groupKey(entry.loc)) ?? [entry];
    const english = siblings.find((s) => s.lang === "en");
    const group: { lang: string; loc: string }[] =
      entry.alternates ?? (english !== undefined ? [...siblings, { lang: "x-default", loc: english.loc }] : siblings);
    const alternates = group
      .map(
        (alt) =>
          `    <xhtml:link rel="alternate" hreflang="${alt.lang}" href="${escapeXml(alt.loc)}"/>`,
      )
      .join("\n");
    const lastmod = entry.lastmod !== null ? `\n    <lastmod>${entry.lastmod}</lastmod>` : "";
    return `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>${lastmod}\n${alternates}\n  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urlBlocks.join("\n")}\n</urlset>\n`;
}
