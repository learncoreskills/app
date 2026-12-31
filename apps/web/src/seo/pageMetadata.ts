import type { Language } from "@learncoreskills/preferences";

import { blogPosts, documentationEntries } from "../content/index.js";
import { extractSummary } from "../content/extractSummary.js";
import { counterpart } from "../content/loadBlog.js";
import { isIndexable } from "./thinPages.js";
import { getGuide } from "../content/loadGuides.js";
import { legalTitle, loadLegal, type LegalPageId } from "../content/loadLegal.js";
import { subjectLabelFor } from "../domain/curriculum/subjectSyllabus.js";
import {
  skillsFrameworkSkillsByDomain,
  skillsFrameworkTierLabels,
  type SkillsFrameworkTier,
} from "../domain/curriculum/skillsFrameworkSkills.js";
import { skillsFrameworkSkillsByDomainFr } from "../domain/curriculum/skillsFrameworkSkills.fr.js";
import { prerenderMathExercises } from "../content/prerenderMathExercises.js";
import { resolveContent } from "../i18n/contentStrings.js";
import { exerciseName } from "../domain/session/exerciseRegistry.js";
import { mathTopicLabel } from "../domain/curriculum/topics.js";
import type {
  PageMetadata,
  RouteDescriptor,
  SubjectGradeRouteDescriptor,
  SyllabusItemRouteDescriptor,
} from "./types.js";

const SITE_ORIGIN = "https://imki.org";
const SITE_NAME = "Imki";
const DEFAULT_SOCIAL_IMAGE = `${SITE_ORIGIN}/social-default.png`;
const ORGANIZATION_LOGO = `${SITE_ORIGIN}/icon-512.png`;

const OTHER_LANGUAGE: Record<Language, Language> = { en: "fr", fr: "en" };

const SITE_COPY: Record<Language, { home: { title: string; description: string }; parent: { title: string; description: string }; docsIndex: { title: string; description: string }; blogIndex: { title: string; description: string } }> = {
  en: {
    home: {
      title: `${SITE_NAME} — Mastery-based practice for children`,
      description:
        "Free, mastery-based practice activities across mathematics and the whole-child skills framework, tracked per child with no lesson videos to sit through.",
    },
    parent: {
      title: `Parent Area — ${SITE_NAME}`,
      description:
        "See your child's mastery progress, export or import their data, and browse the full skills-competency reference — all from one parent-facing dashboard.",
    },
    docsIndex: {
      title: `Documentation — ${SITE_NAME}`,
      description:
        "Every specification and reference document behind this product, shipped and planned, in one browsable index.",
    },
    blogIndex: {
      title: `Blog — ${SITE_NAME}`,
      description: "The story of this project, told one post at a time as new features ship.",
    },
  },
  fr: {
    home: {
      title: `${SITE_NAME} — Entraînement basé sur la maîtrise pour les enfants`,
      description:
        "Des activités d'entraînement gratuites et basées sur la maîtrise, en mathématiques et sur l'ensemble des compétences de l'enfant, suivies individuellement, sans vidéos de cours à regarder.",
    },
    parent: {
      title: `Espace parent — ${SITE_NAME}`,
      description:
        "Suivez la progression de votre enfant, exportez ou importez ses données, et parcourez la référence complète des compétences — depuis un tableau de bord dédié aux parents.",
    },
    docsIndex: {
      title: `Documentation — ${SITE_NAME}`,
      description:
        "Chaque spécification et document de référence derrière ce produit, publié ou prévu, dans un index consultable.",
    },
    blogIndex: {
      title: `Blog — ${SITE_NAME}`,
      description: "L'histoire de ce projet, racontée au fil des fonctionnalités livrées.",
    },
  },
};

const GRADE_TIERS: SkillsFrameworkTier[] = ["K", "G1", "G2", "G3", "G4", "G5", "G6"];

/** Lowest/highest grade tier this domain's syllabus covers, and its total bullet count across all
 *  tiers — built from the same `skillsFrameworkSkillsByDomain` data the syllabus page itself
 *  renders (research.md Decision 6), never a separate hand-written per-subject blurb. */
function syllabusScopeFor(
  domainKey: string,
  lang: Language,
): { lowest: string; highest: string; count: number } | null {
  const byTier = skillsFrameworkSkillsByDomain[domainKey];
  if (byTier === undefined) return null;

  const tiersWithContent = GRADE_TIERS.filter((tier) => (byTier[tier]?.length ?? 0) > 0);
  if (tiersWithContent.length === 0) return null;

  const count = tiersWithContent.reduce((sum, tier) => sum + (byTier[tier]?.length ?? 0), 0);
  const tierLabel = (tier: SkillsFrameworkTier) =>
    resolveContent(`skillsFramework.tier.${tier}`, lang, skillsFrameworkTierLabels[tier]);
  return {
    lowest: tierLabel(tiersWithContent[0]!),
    highest: tierLabel(tiersWithContent[tiersWithContent.length - 1]!),
    count,
  };
}

function subjectDescriptionFor(subjectId: string, label: string, lang: Language): string {
  const scope = syllabusScopeFor(subjectId, lang);
  if (scope === null) {
    return fallbackDescription(label, lang);
  }
  if (lang === "fr") {
    return scope.lowest === scope.highest
      ? `Le programme de ${label} pour ${scope.lowest}, avec ${scope.count} compétences.`
      : `Le programme de ${label}, de ${scope.lowest} à ${scope.highest}, avec ${scope.count} compétences au total.`;
  }
  return scope.lowest === scope.highest
    ? `The ${label} syllabus for ${scope.lowest}, covering ${scope.count} competencies.`
    : `The ${label} syllabus, from ${scope.lowest} through ${scope.highest}, covering ${scope.count} competencies in total.`;
}

/** FR-016 fallback: never an empty string, never the home page's description verbatim
 *  (research.md Decision 6). */
function fallbackDescription(title: string, lang: Language): string {
  return lang === "fr" ? `${title} — ${SITE_NAME}` : `${title} — ${SITE_NAME}`;
}

/** A short, language-appropriate lead-in for `doc`/`blogPost` descriptions. The underlying doc/
 *  post content has no French translation yet (research.md Decision 4 — French pages reuse the
 *  same English content rather than blocking on a translation effort), so without this, an
 *  `/en/docs/x` and `/fr/docs/x` page would derive byte-identical descriptions from the same
 *  English excerpt — violating SC-002's "no two pages share identical title+description" across
 *  the whole site (which spans both languages). This keeps the excerpt itself untranslated and
 *  honest, while still making every URL's metadata distinct. */
function localizedLeadIn(lang: Language): string {
  return lang === "fr" ? "En anglais : " : "";
}

/**
 * someimprovements.md #13: `itemLabel` on a syllabus-entry/activity route (routes.ts) is always
 * the English source text (a `skillsFrameworkSkillsByDomain` bullet, or an exercise's own
 * `label`) — the URL slug it's derived from is deliberately language-invariant (routes.ts's own
 * comment: "the path after it is identical across languages"), but that means the *display* text
 * baked into `itemLabel` needs its own translation for an "fr" route's title/description.
 * First tries an exact English-text match against the parallel French bullet array at the same
 * index (skillsFrameworkSkillsByDomainFr, same shape/order as skillsFrameworkSkillsByDomain by
 * construction — both built from the same source list); falls back to `resolveContent`'s
 * `exercise.<key>.label` keys for an activity route (subjectId is always "mathematics" there);
 * falls back to the English `itemLabel` itself if neither matches (never blocks rendering on a
 * translation gap, same contract as `resolveContent`). */
function translateItemLabel(itemLabel: string, subjectId: string, lang: Language): string {
  if (lang !== "fr") return itemLabel;

  const byTier = skillsFrameworkSkillsByDomain[subjectId];
  const byTierFr = skillsFrameworkSkillsByDomainFr[subjectId];
  if (byTier !== undefined && byTierFr !== undefined) {
    for (const tier of GRADE_TIERS) {
      const index = byTier[tier]?.indexOf(itemLabel) ?? -1;
      if (index !== -1) {
        const translated = byTierFr[tier]?.[index];
        if (translated !== undefined) return translated;
      }
    }
  }

  const exercise = prerenderMathExercises.find((e) => e.label === itemLabel);
  if (exercise !== undefined) return exerciseName(exercise, lang);

  return itemLabel;
}

function canonicalUrlFor(route: RouteDescriptor): string {
  return `${SITE_ORIGIN}/${route.lang}${route.path === "/" ? "" : route.path}`;
}

function hreflangAlternatesFor(route: RouteDescriptor): PageMetadata["hreflangAlternates"] {
  // Every page that has a translation names itself, the other language and x-default = English.
  if (route.kind === "blogPost") {
    // Only true counterparts (same slug, other language) (contract §3).
    const post = blogPosts.find((p) => p.id === route.sourceId);
    const twin = post !== undefined ? counterpart(post, blogPosts) : undefined;
    if (post === undefined || twin === undefined) return [];
    const english = post.lang === "en" ? post : twin;
    const urlOf = (p: { lang: string; id: string }): string => `${SITE_ORIGIN}/${p.lang}/blog/${p.id}`;
    return [
      { lang: post.lang, url: urlOf(post) },
      { lang: twin.lang, url: urlOf(twin) },
      { lang: "x-default", url: urlOf(english) },
    ];
  }
  const other = OTHER_LANGUAGE[route.lang];
  const urlIn = (lang: Language): string => canonicalUrlFor({ ...route, lang });
  return [
    { lang: route.lang, url: urlIn(route.lang) },
    { lang: other, url: urlIn(other) },
    { lang: "x-default", url: urlIn("en") },
  ];
}

/** One preview image per page family and language (100 FR-010). */
function socialImageFor(route: RouteDescriptor): string {
  const subjectId = (route as Partial<SyllabusItemRouteDescriptor>).subjectId ?? route.sourceId;
  const family =
    route.kind === "blogPost" || route.kind === "blogIndex" || route.kind === "guide"
      ? "articles"
      : route.kind === "home" || subjectId === "mathematics"
        ? "maths"
        : undefined;
  return family === undefined ? DEFAULT_SOCIAL_IMAGE : `${SITE_ORIGIN}/social-${family}${route.lang === "fr" ? "-fr" : ""}.png`;
}

function buildMetadata(
  route: RouteDescriptor,
  title: string,
  description: string,
  options: {
    type: "website" | "article";
    image?: string;
    structuredData?: Record<string, unknown> | null;
  },
): PageMetadata {
  const url = canonicalUrlFor(route);
  const image = options.image ?? socialImageFor(route);
  return {
    title,
    description,
    canonicalUrl: url,
    hreflangAlternates: hreflangAlternatesFor(route),
    openGraph: {
      title,
      description,
      url,
      image,
      type: options.type,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      image,
    },
    structuredData: options.structuredData ?? null,
    ...(isIndexable(route) ? {} : { noindex: true }),
  };
}

/** Pure function mapping one `RouteDescriptor` to one `PageMetadata` value (contracts/
 *  page-metadata.contract.md). No I/O, no `Date.now()`/`Math.random()` — repeated calls with the
 *  same route produce byte-identical output (contract §7). */
export function pageMetadataFor(route: RouteDescriptor): PageMetadata {
  switch (route.kind) {
    case "home": {
      const copy = SITE_COPY[route.lang].home;
      return buildMetadata(route, copy.title, copy.description, {
        type: "website",
        structuredData: {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: SITE_NAME,
          url: SITE_ORIGIN,
          logo: ORGANIZATION_LOGO,
          description: copy.description,
          inLanguage: route.lang,
        },
      });
    }

    case "parent": {
      const copy = SITE_COPY[route.lang].parent;
      return buildMetadata(route, copy.title, copy.description, { type: "website" });
    }

    case "legal": {
      const page = route.sourceId as LegalPageId;
      const title = `${legalTitle(page, route.lang)} — ${SITE_NAME}`;
      const description = truncateForMeta(extractSummary(loadLegal(page, route.lang)));
      return buildMetadata(route, title, description, { type: "website" });
    }

    case "docsIndex": {
      const copy = SITE_COPY[route.lang].docsIndex;
      return buildMetadata(route, copy.title, copy.description, { type: "website" });
    }

    case "guide": {
      const guide = getGuide(route.sourceId ?? "", route.lang);
      const title = `${guide?.title ?? route.sourceId ?? "Guide"} — ${SITE_NAME}`;
      const summary = guide?.summary ?? "";
      const description =
        summary.length > 0 ? truncateForMeta(summary) : fallbackDescription(guide?.title ?? "Guide", route.lang);
      return buildMetadata(route, title, description, {
        type: "article",
        structuredData: {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: guide?.title ?? route.sourceId ?? "Guide",
          inLanguage: route.lang,
        },
      });
    }

    case "blogIndex": {
      const copy = SITE_COPY[route.lang].blogIndex;
      return buildMetadata(route, copy.title, copy.description, { type: "website" });
    }

    case "subject": {
      const label = subjectLabelFor(route.sourceId ?? "", route.lang);
      const description = subjectDescriptionFor(route.sourceId ?? "", label, route.lang);
      return buildMetadata(route, label, description, { type: "website" });
    }

    case "subjectGrade": {
      const { subjectId, grade, tab, topic } = route as SubjectGradeRouteDescriptor;
      const subjectLabel =
        topic !== undefined
          ? `${subjectLabelFor(subjectId, route.lang)} · ${mathTopicLabel(topic, route.lang)}`
          : subjectLabelFor(subjectId, route.lang);
      const gradeLabel = resolveContent(`skillsFramework.tier.${grade}`, route.lang, skillsFrameworkTierLabels[grade]);
      const tabLabel =
        tab === "activity" ? (route.lang === "fr" ? "Activités" : "Activities") : route.lang === "fr" ? "Programme" : "Syllabus";
      const title = `${subjectLabel} — ${gradeLabel} (${tabLabel})`;
      const description =
        route.lang === "fr"
          ? `${tabLabel} de ${subjectLabel} pour ${gradeLabel} sur Imki.`
          : `${subjectLabel} ${tabLabel.toLowerCase()} for ${gradeLabel} on Imki.`;
      return buildMetadata(route, title, truncateForMeta(description), { type: "website" });
    }

    case "syllabusEntry": {
      const { itemLabel, subjectId, grade } = route as SyllabusItemRouteDescriptor;
      const subjectLabel = subjectLabelFor(subjectId, route.lang);
      const translatedItemLabel = translateItemLabel(itemLabel, subjectId, route.lang);
      const gradeLabel = resolveContent(`skillsFramework.tier.${grade}`, route.lang, skillsFrameworkTierLabels[grade]);
      const title = `${translatedItemLabel} — ${subjectLabel} (${gradeLabel})`;
      const description =
        route.lang === "fr"
          ? `Compétence du programme de ${subjectLabel} (${gradeLabel}) : ${translatedItemLabel}`
          : `${subjectLabel} syllabus skill (${gradeLabel}): ${translatedItemLabel}`;
      return buildMetadata(route, title, truncateForMeta(description), {
        type: "article",
        structuredData: {
          "@context": "https://schema.org",
          "@type": "LearningResource",
          name: itemLabel,
          about: subjectLabel,
        },
      });
    }

    case "activity": {
      const { itemLabel, subjectId, grade } = route as SyllabusItemRouteDescriptor;
      const subjectLabel = subjectLabelFor(subjectId, route.lang);
      const translatedItemLabel = translateItemLabel(itemLabel, subjectId, route.lang);
      const gradeLabel = resolveContent(`skillsFramework.tier.${grade}`, route.lang, skillsFrameworkTierLabels[grade]);
      const title = `${translatedItemLabel} — ${subjectLabel} ${route.lang === "fr" ? "Activité" : "Activity"} (${gradeLabel})`;
      const description =
        route.lang === "fr"
          ? `Activité de pratique « ${translatedItemLabel} » en ${subjectLabel} (${gradeLabel}), avec suivi de la maîtrise.`
          : `A mastery-tracked "${translatedItemLabel}" practice activity in ${subjectLabel} (${gradeLabel}).`;
      return buildMetadata(route, title, truncateForMeta(description), {
        type: "article",
        structuredData: {
          "@context": "https://schema.org",
          "@type": "LearningResource",
          name: translatedItemLabel,
          about: subjectLabel,
          learningResourceType: "Exercise",
        },
      });
    }

    case "doc": {
      const entry = documentationEntries.find((e) => e.id === route.sourceId);
      // 029-independent-deployment (US4): entry.title is already computed at publish time
      // (specs/scripts/buildDocsIndex.ts's extractTitle call, or loadSpecs.ts for "spec" entries)
      // — no need to re-derive it from entry.content here (which is empty for product/
      // architecture entries unless prerenderEntry.ts's eager content fill has already run).
      const title = entry?.title ?? route.sourceId ?? "Document";
      const summary = entry !== undefined ? extractSummary(entry.content) : "";
      const description =
        summary.length > 0
          ? truncateForMeta(`${localizedLeadIn(route.lang)}${summary}`)
          : fallbackDescription(title, route.lang);
      return buildMetadata(route, title, description, {
        type: "article",
        structuredData: {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: title,
        },
      });
    }

    case "blogPost": {
      const post = blogPosts.find((p) => p.id === route.sourceId);
      const title = post?.title ?? route.sourceId ?? "Blog post";
      const summary = post?.summary ?? "";
      // 058: a post is only routed under its own language, so no "In English:" lead-in is needed.
      const description =
        summary.length > 0 ? truncateForMeta(summary) : fallbackDescription(title, route.lang);
      return buildMetadata(route, title, description, {
        type: "article",
        structuredData: {
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: title,
          inLanguage: post?.lang ?? route.lang,
          ...(post !== undefined ? { datePublished: post.date } : {}),
        },
      });
    }

    case "legacyRedirect":
      // Never emitted in a page's normal metadata form — the prerender script's redirect-page
      // writer (T024/T032) handles legacyRedirect routes separately, without calling this function.
      throw new Error("pageMetadataFor: legacyRedirect routes have no page metadata");
  }
}

const META_DESCRIPTION_TARGET = 160;

/** `extractSummary`'s existing 200-char cap re-checked against typical meta-description length
 *  guidance (~155-160 chars, contract's "target ~155-160 chars"). */
function truncateForMeta(summary: string): string {
  if (summary.length <= META_DESCRIPTION_TARGET) return summary;
  const truncated = summary.slice(0, META_DESCRIPTION_TARGET);
  const lastSpace = truncated.lastIndexOf(" ");
  return `${truncated.slice(0, lastSpace > 0 ? lastSpace : META_DESCRIPTION_TARGET)}…`;
}
