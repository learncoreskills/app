import type { Language } from "@learncoreskills/preferences";

/**
 * Chrome/UI text only (nav labels, headings, generic microcopy) — never a substitute for
 * `PageMetadata` content derivation (data-model.md `TranslationTable` scope boundary). Subject/doc/
 * post content stays sourced from `curriculum.ts`/`content/index.ts`.
 */
export type StringKey =
  | "nav.home"
  | "nav.documentation"
  | "nav.blog"
  | "nav.parentArea"
  | "docsIndex.heading"
  | "docsIndex.intro"
  | "blogIndex.heading"
  | "blogIndex.intro"
  | "subjectPage.comingSoon";

/** Every `StringKey` MUST have both an "en" and "fr" entry — a missing key is a `tsc` compile
 *  error by construction (data-model.md validation rule), not a runtime gap. */
export const strings: Record<Language, Record<StringKey, string>> = {
  en: {
    "nav.home": "Home",
    "nav.documentation": "Documentation",
    "nav.blog": "Blog",
    "nav.parentArea": "Parent Area",
    "docsIndex.heading": "Documentation",
    "docsIndex.intro":
      "Every specification and reference document behind this product, shipped and planned.",
    "blogIndex.heading": "Blog",
    "blogIndex.intro": "The story of this project, one post per day, newest first.",
    "subjectPage.comingSoon": "Practice activities for this subject are coming soon.",
  },
  fr: {
    "nav.home": "Accueil",
    "nav.documentation": "Documentation",
    "nav.blog": "Blog",
    "nav.parentArea": "Espace parent",
    "docsIndex.heading": "Documentation",
    "docsIndex.intro":
      "Chaque spécification et document de référence derrière ce produit, publié ou prévu.",
    "blogIndex.heading": "Blog",
    "blogIndex.intro": "L'histoire de ce projet, un article par jour, du plus récent au plus ancien.",
    "subjectPage.comingSoon": "Les activités de pratique pour cette matière arrivent bientôt.",
  },
};
