/// <reference types="vite/client" />

/** Build date in YYYYMMDD form, injected by vite.config.ts's `define`. */
declare const __BUILD_DATE__: string;

/**
 * Ambient module declaration for the vendored mathematics subject bundle
 * (vendor/learncoreskills-subject-math-0.1.0.tgz) — its build no longer emits a `.d.ts`
 * alongside `dist/subject-math.js` (030-math-skills-reference-migration), so TypeScript would
 * otherwise treat this import as an implicit-any error. Every consumer already treats the loaded
 * module as untyped at the framework boundary — reading it via `getLoadedSubjectModule()` and
 * casting to its own locally-declared shape (see curriculum.ts's `MathSubjectModuleShape`,
 * skillsFrameworkSkills.ts's) rather than relying on this package's own types — so a minimal
 * `unknown` default export here costs nothing beyond `test-setup.ts`'s one call site.
 */
declare module "@learncoreskills/subject-math" {
  import type { SubjectModule } from "@learncoreskills/subject-contract";

  const mathSubjectEntry: () => SubjectModule & Record<string, unknown>;
  export default mathSubjectEntry;

  /** The detailed K-G6 syllabus (057), as the subject exports it - only the fields the app reads. */
  type Localized = { en: string; fr: string };
  export const syllabus: {
    version: 1;
    levels: { id: string; ageBand: string; gating: boolean; intro: Localized }[];
    topics: { code: string; group: string; name: Localized; description: Localized }[];
    skills: {
      id: string;
      level: string;
      topic: string;
      order: number;
      title: Localized;
      description: Localized;
      referenceRows: string[];
      label?: "introduce-only" | "bridge" | "explore";
      prerequisites: string[];
      /** 058-adsense-compliance: original per-skill text, per language it exists in. */
      enrichment?: Partial<Record<"en" | "fr", { meaning: string; examples: string[]; commonMistakes: string[] }>>;
      activities: { slug: string; role: string; status: "built" | "planned"; exerciseKey?: string; idea?: Localized }[];
    }[];
  };
  export function skillById(id: string): (typeof syllabus)["skills"][number] | undefined;
  export function enrichmentMarkdown(
    enrichment: { meaning: string; examples: string[]; commonMistakes: string[] },
    lang: "en" | "fr",
  ): string;
}
