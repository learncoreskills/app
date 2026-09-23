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
}
