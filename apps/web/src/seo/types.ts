import type { Language } from "@learncoreskills/preferences";

/**
 * One crawlable URL, before metadata is computed for it (data-model.md `RouteDescriptor`).
 * `path` never contains a language prefix — that's added when a descriptor becomes a concrete URL.
 * `"legacyRedirect"` is not in data-model.md's own list of kinds; it's added here (per tasks.md
 * T002) to give bare/unprefixed paths (research.md Decision 3) their own descriptor kind so
 * `routes.ts` and the sitemap exclusion rule have something concrete to filter on.
 */
export interface RouteDescriptor {
  path: string;
  lang: Language;
  kind:
    | "home"
    | "subject"
    | "syllabusEntry"
    | "activity"
    | "docsIndex"
    | "doc"
    | "blogIndex"
    | "blogPost"
    | "parent"
    | "legacyRedirect";
  sourceId: string | null;
}

/** someimprovements.md (#8): `syllabusEntry`/`activity` routes need both their subject id and
 *  their own item slug to build a path/URL/label — `sourceId` alone (one string) isn't enough, so
 *  these two kinds also carry `subjectId` and `itemLabel` (the row/activity's display text, for
 *  `pageMetadataFor`). Every other kind leaves these undefined. */
export interface SyllabusItemRouteDescriptor extends RouteDescriptor {
  kind: "syllabusEntry" | "activity";
  subjectId: string;
  itemLabel: string;
}

/**
 * The full per-URL SEO payload baked into one prerendered page's `<head>` (data-model.md
 * `PageMetadata`, contracts/page-metadata.contract.md's Interface section).
 */
export interface PageMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  hreflangAlternates: { lang: Language; url: string }[];
  openGraph: {
    title: string;
    description: string;
    url: string;
    image: string;
    type: "website" | "article";
  };
  twitter: {
    card: "summary_large_image";
    title: string;
    description: string;
    image: string;
  };
  structuredData: Record<string, unknown> | null;
}

/** One `<url>` element in `sitemap.xml` (data-model.md `SitemapEntry`). */
export interface SitemapEntry {
  loc: string;
  lang: Language;
  lastmod: string | null;
}
