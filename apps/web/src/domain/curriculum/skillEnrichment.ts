import type { Language } from "@learncoreskills/preferences";

/**
 * Per-skill enrichment text (058-adsense-compliance, FR-027), authored in the mathematics subject
 * (`subjects/mathematics/src/syllabus/enrichment/`). The markdown form below MUST match
 * `enrichmentMarkdown` in that repo (a test compares the two against the real package).
 */
export interface SkillEnrichment {
  meaning: string;
  examples: string[];
  commonMistakes: string[];
}

const HEADINGS: Record<Language, { meaning: string; examples: string; mistakes: string }> = {
  en: { meaning: "What this skill means", examples: "Things to try", mistakes: "Common mistakes" },
  fr: { meaning: "Ce que signifie cette compétence", examples: "À essayer", mistakes: "Erreurs fréquentes" },
};

export function enrichmentMarkdown(enrichment: SkillEnrichment, lang: Language): string {
  const h = HEADINGS[lang];
  return [
    `## ${h.meaning}`,
    enrichment.meaning,
    `## ${h.examples}`,
    ...enrichment.examples.map((example) => `- ${example}`),
    `## ${h.mistakes}`,
    ...enrichment.commonMistakes.map((mistake) => `- ${mistake}`),
  ].join("\n\n");
}

/** `"k-ns-4-touch-each-object-once"` -> `"K-NS-4"`; undefined for a slug without a skill id prefix. */
export function skillIdFromSlug(slug: string): string | undefined {
  const match = /^((?:k|g[1-6])-[a-z]+-\d+)(?:-|$)/.exec(slug);
  return match?.[1]?.toUpperCase();
}
