import type { SiteConfig } from "../config/siteConfig.js";
import { isSeaSegment } from "../domain/sea/seaRoutes.js";
import type { RouteDescriptor } from "../seo/types.js";

/** Readable words a page must carry before an ad may appear beside it (AdSense: no ads on screens
 *  without substantial publisher content). */
export const MIN_AD_CONTENT_WORDS = 300;

/** 058-adsense-compliance (data-model.md AdPolicy): what kind of screen a route is, for ads. */
export type AdRouteKind =
  | "home"
  | "activity"
  | "parent"
  | "docs"
  | "legal"
  | "news"
  | "article"
  | "syllabusList"
  | "syllabusDeep"
  | "notFound"
  | "redirect"
  | "loading";

export type AdMode = "article" | "list" | "none";

/** Only parent-facing articles and the main pages may show an ad: the home page, a subject's and a
 *  grade's syllabus (061-home-marketing-ad: home is eligible, in `list` mode, once its marketing text
 *  clears the word threshold). Deep syllabus screens (topic lists, topic-level syllabus, activity
 *  lists) never do, nor does anything else: activities, parent area, docs, legal pages, news,
 *  error/redirect/loading. */
export const AD_POLICY: Record<AdRouteKind, AdMode> = {
  home: "list",
  activity: "none",
  parent: "none",
  docs: "none",
  legal: "none",
  news: "none",
  article: "article",
  syllabusList: "list",
  syllabusDeep: "none",
  notFound: "none",
  redirect: "none",
  loading: "none",
};

/** Every `RouteDescriptor` kind in `seo/routes.ts` has a classification here. It is typed as a full
 *  record, so adding a route kind without deciding its ad policy fails to compile. `blogPost` is
 *  resolved per post (article vs news) by `adRouteKindForDescriptor`. */
export const ROUTE_KIND_AD_KIND: Record<RouteDescriptor["kind"], AdRouteKind | "blogPost"> = {
  home: "home",
  subject: "syllabusList",
  subjectGrade: "syllabusList",
  syllabusEntry: "syllabusDeep",
  activity: "activity",
  docsIndex: "docs",
  doc: "docs",
  guide: "docs",
  blogIndex: "docs",
  blogPost: "blogPost",
  parent: "parent",
  legal: "legal",
  legacyRedirect: "redirect",
};

export function adRouteKindForDescriptor(kind: RouteDescriptor["kind"], postKind?: "article" | "news"): AdRouteKind {
  const mapped = ROUTE_KIND_AD_KIND[kind];
  return mapped === "blogPost" ? (postKind === "news" ? "news" : "article") : mapped;
}

/** Same classification from a browser pathname (`/en/blog/x`, `/fr/mathematics/g1`, ...), for the
 *  navigation guard, which has no route descriptor. `newsIds` says which blog ids are project news. */
export function adRouteKindForPath(pathname: string, newsIds: ReadonlySet<string> = new Set()): AdRouteKind {
  const segments = pathname.split("/").filter((s) => s.length > 0);
  if (segments[0] === "en" || segments[0] === "fr") segments.shift();
  const [first, second] = segments;
  if (first === undefined) return "home";
  if (first === "parent") return "parent";
  if (first === "docs") return "docs";
  if (first === "privacy" || first === "about" || first === "contact" || first === "terms") return "legal";
  if (first === "blog") {
    if (second === undefined) return "docs";
    return newsIds.has(second) ? "news" : "article";
  }
  // The Math Sea is a child's game from its first screen (095): never an ad.
  if (first === "mathematics" && isSeaSegment(second)) return "syllabusDeep";
  // Subject pages: one activity's own page (`.../activities/<slug>` or `.../activity/<slug>.html`)
  // is an activity. The main pages are a subject (`/<subject>`) and a grade (`/<subject>/<grade>`)
  // and the grade's syllabus tab (`/<subject>/<grade>/syllabus`); any deeper page is a topic screen.
  for (const marker of ["activities", "activity"]) {
    const at = segments.indexOf(marker);
    if (at !== -1 && at < segments.length - 1) return "activity";
  }
  const isMain = segments.length <= 2 || (segments.length === 3 && segments[2] === "syllabus");
  return isMain ? "syllabusList" : "syllabusDeep";
}

/** `none` when ads are switched off, the screen kind is ineligible, or the page has too little
 *  readable text; otherwise the slot mode for that kind. */
export function adSlotMode(kind: AdRouteKind, readableWords: number, config: Pick<SiteConfig, "adsEnabled">): AdMode {
  if (!config.adsEnabled) return "none";
  const mode = AD_POLICY[kind];
  if (mode === "none") return "none";
  return readableWords >= MIN_AD_CONTENT_WORDS ? mode : "none";
}
