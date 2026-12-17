import type { Language } from "@learncoreskills/preferences";
import type { SkillsFrameworkTier } from "../domain/curriculum/skillsFrameworkSkills.js";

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
    | "subjectGrade"
    | "docsIndex"
    | "doc"
    | "guide"
    | "blogIndex"
    | "blogPost"
    | "parent"
    | "legal"
    | "legacyRedirect";
  sourceId: string | null;
  /** 041-syllabus-grade-url-structure (data-model.md): present only when `kind ===
   *  "legacyRedirect"` — the new canonical path this old URL should redirect to. Required for
   *  every `legacyRedirect`-kind descriptor (validation rule); absent for every other kind. */
  redirectTo?: string;
}

/** someimprovements.md (#8): `syllabusEntry`/`activity` routes need both their subject id and
 *  their own item slug to build a path/URL/label — `sourceId` alone (one string) isn't enough, so
 *  these two kinds also carry `subjectId` and `itemLabel` (the row/activity's display text, for
 *  `pageMetadataFor`). Every other kind leaves these undefined.
 *  041-syllabus-grade-url-structure (data-model.md): also carries `grade` — every syllabus row/
 *  activity descriptor now originates from a per-tier loop, so the tier is always known at
 *  construction time, never inferred later. */
export interface SyllabusItemRouteDescriptor extends RouteDescriptor {
  kind: "syllabusEntry" | "activity";
  subjectId: string;
  itemLabel: string;
  grade: SkillsFrameworkTier;
  /** Detailed-syllabus skill id (`"K-NS-4"`), when the page is one skill's; lets the thin-page rule find its enrichment. */
  skillId?: string;
  /** Present when the activity is a standalone game (094): the static page describes it as one. */
  game?: { questions: number; minutes?: number };
}

/** A subject's grade-level landing page (`/:subjectId/:grade`, Syllabus tab) or its Activity tab
 *  (`/:subjectId/:grade/activity`) — the grade and tab live in the URL so a refresh or shared link
 *  keeps them. */
export interface SubjectGradeRouteDescriptor extends RouteDescriptor {
  kind: "subjectGrade";
  subjectId: string;
  grade: SkillsFrameworkTier;
  tab: "syllabus" | "activity";
  /** Mathematics topic id (`topics.ts`); absent for the grade overview and for other subjects. */
  topic?: string;
}

/**
 * The full per-URL SEO payload baked into one prerendered page's `<head>` (data-model.md
 * `PageMetadata`, contracts/page-metadata.contract.md's Interface section).
 */
export interface PageMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  hreflangAlternates: { lang: Language | "x-default"; url: string }[];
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
  /** Thin generated pages and internal documents: `<meta name="robots" content="noindex">` (FR-020). */
  noindex?: boolean;
}

/** One `<url>` element in `sitemap.xml` (data-model.md `SitemapEntry`). */
export interface SitemapEntry {
  loc: string;
  lang: Language;
  lastmod: string | null;
  /** Blog posts only: the hreflang group (true counterparts + x-default), when it is not simply
   *  "the same path in the other language". */
  alternates?: { lang: Language | "x-default"; loc: string }[];
}
