import type { Language } from "@learncoreskills/preferences";

import { getGuide } from "../content/loadGuides.js";
import { enrichmentMarkdown } from "../domain/curriculum/skillEnrichment.js";
import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "../domain/curriculum/skillsFrameworkSkills.js";
import { skillsFrameworkSkillsByDomainFr } from "../domain/curriculum/skillsFrameworkSkills.fr.js";
import { hasDetailedSyllabus, syllabusSkillById, syllabusSkillsForTier, type SyllabusSkillView } from "../domain/curriculum/syllabusSkills.js";
import { readableWordCount } from "./readableWords.js";
import type { RouteDescriptor, SubjectGradeRouteDescriptor, SyllabusItemRouteDescriptor } from "./types.js";

/** A generated page below this many readable words is "thin" (FR-020/FR-027): noindex and left out
 *  of the sitemap until it is enriched. */
export const THIN_PAGE_WORDS = 300;

const GRADE_TIERS: SkillsFrameworkTier[] = ["K", "G1", "G2", "G3", "G4", "G5", "G6"];

/** Routes whose text is generated from the syllabus data rather than written as a page. */
const GENERATED_KINDS: ReadonlySet<RouteDescriptor["kind"]> = new Set(["subject", "subjectGrade", "syllabusEntry", "activity"]);

export type Indexability = "ok" | "thin" | "internal";

export interface PageIndexability {
  /** Readable words the page carries; null for hand-written pages the rule does not measure. */
  readableWords: number | null;
  status: Indexability;
}

export interface ThinPageEntry {
  path: string;
  lang: Language;
  readableWords: number | null;
  thin: boolean;
  /** Subject id for generated pages (the per-subject totals in the build report). */
  subject: string | null;
}

function skillText(skill: SyllabusSkillView, lang: Language, withEnrichment: boolean): string {
  const parts = [skill.title[lang], skill.description[lang]];
  const enrichment = skill.enrichment?.[lang];
  if (withEnrichment && enrichment !== undefined) parts.push(enrichmentMarkdown(enrichment, lang));
  return parts.join("\n\n");
}

function referenceLabels(subjectId: string, tier: SkillsFrameworkTier, lang: Language): string[] {
  const table = lang === "fr" ? skillsFrameworkSkillsByDomainFr : skillsFrameworkSkillsByDomain;
  return table[subjectId]?.[tier] ?? skillsFrameworkSkillsByDomain[subjectId]?.[tier] ?? [];
}

function subjectGradeWords(route: SubjectGradeRouteDescriptor, lang: Language): number {
  if (route.subjectId === "mathematics" && hasDetailedSyllabus()) {
    const skills = syllabusSkillsForTier(route.grade).filter((skill) => route.topic === undefined || skill.topic === route.topic);
    if (route.tab === "activity") {
      return readableWordCount(skills.filter((skill) => skill.builtExerciseKeys.length > 0).map((skill) => skill.title[lang]).join("\n"));
    }
    return readableWordCount(skills.map((skill) => skillText(skill, lang, false)).join("\n\n"));
  }
  return readableWordCount(referenceLabels(route.subjectId, route.grade, lang).join("\n"));
}

function subjectWords(subjectId: string, lang: Language): number {
  if (subjectId === "mathematics" && hasDetailedSyllabus()) {
    return readableWordCount(GRADE_TIERS.flatMap((tier) => syllabusSkillsForTier(tier)).map((skill) => skillText(skill, lang, false)).join("\n\n"));
  }
  return readableWordCount(GRADE_TIERS.flatMap((tier) => referenceLabels(subjectId, tier, lang)).join("\n"));
}

function syllabusEntryWords(route: SyllabusItemRouteDescriptor & { skillId?: string }, lang: Language): number {
  const skill = route.skillId !== undefined ? syllabusSkillById(route.skillId) : undefined;
  if (skill !== undefined) return readableWordCount(skillText(skill, lang, true));
  return readableWordCount(route.itemLabel);
}

/** Whether a route's page may be indexed and listed in the sitemap, and why not. Pure. */
export function pageIndexability(route: RouteDescriptor): PageIndexability {
  switch (route.kind) {
    // Internal specification, product and architecture documents are never indexed (FR-020).
    case "doc":
      return { readableWords: null, status: "internal" };
    case "guide": {
      const guide = getGuide(route.sourceId ?? "", route.lang);
      if (guide === undefined) return { readableWords: 0, status: "thin" };
      return measured(readableWordCount(`${guide.title}
${guide.summary}
${guide.body}`));
    }
    case "subject": {
      // Only mathematics has activities: the others' overview is a bare list of grades (100 FR-004).
      const page = measured(subjectWords(route.sourceId ?? "", route.lang));
      return route.sourceId === "mathematics" ? page : { ...page, status: "thin" };
    }
    case "subjectGrade": {
      const grade = route as SubjectGradeRouteDescriptor;
      const page = measured(subjectGradeWords(grade, route.lang));
      return grade.subjectId !== "mathematics" && grade.tab === "activity" ? { ...page, status: "thin" } : page;
    }
    case "syllabusEntry": {
      // A skill with a game to play is a page worth finding, however short (100 FR-005).
      const entry = route as SyllabusItemRouteDescriptor & { skillId?: string };
      const page = measured(syllabusEntryWords(entry, route.lang));
      const playable = entry.skillId !== undefined && (syllabusSkillById(entry.skillId)?.builtExerciseKeys.length ?? 0) > 0;
      return playable ? { ...page, status: "ok" } : page;
    }
    case "activity":
      return measured(readableWordCount((route as SyllabusItemRouteDescriptor).itemLabel));
    default:
      return { readableWords: null, status: "ok" };
  }
}

function measured(words: number): PageIndexability {
  return { readableWords: words, status: words >= THIN_PAGE_WORDS ? "ok" : "thin" };
}

export function isIndexable(route: RouteDescriptor): boolean {
  return route.kind !== "legacyRedirect" && pageIndexability(route).status === "ok";
}

/** One entry per measured route (generated pages and documents), for `dist/thin-pages.json`. */
export function thinPageReport(routes: RouteDescriptor[]): ThinPageEntry[] {
  return routes
    .filter((route) => GENERATED_KINDS.has(route.kind) || route.kind === "doc" || route.kind === "guide")
    .map((route) => {
      const { readableWords, status } = pageIndexability(route);
      const subject = route.kind === "subject" ? route.sourceId : GENERATED_KINDS.has(route.kind) ? (route as SyllabusItemRouteDescriptor).subjectId ?? null : null;
      return { path: route.path, lang: route.lang, readableWords, thin: status !== "ok", subject };
    });
}

/** Thin-page totals per subject (generated pages only), for the build log. */
export function thinTotalsBySubject(report: ThinPageEntry[]): { subject: string; thin: number; total: number }[] {
  const totals = new Map<string, { thin: number; total: number }>();
  for (const entry of report) {
    if (entry.subject === null) continue;
    const t = totals.get(entry.subject) ?? { thin: 0, total: 0 };
    t.total += 1;
    if (entry.thin) t.thin += 1;
    totals.set(entry.subject, t);
  }
  return [...totals].map(([subject, t]) => ({ subject, ...t })).sort((a, b) => b.thin - a.thin);
}
