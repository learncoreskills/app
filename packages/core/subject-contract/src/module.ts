import type { Competency } from "@learncoreskills/competency-model";
import type { Plugin } from "@learncoreskills/plugin-engine";

/** The framework calls this once, immediately after a successful dynamic import(), before
 *  treating the subject as ready. MUST be synchronous or return a Promise that settles quickly
 *  (no network calls inside register() — all of a subject's own assets are already co-located in
 *  its own bundle). */
export interface SubjectModule {
  /** Same value as this subject's own manifest.subjectId — the framework MUST reject the subject
   *  (unavailable/incompatible) if these disagree, per FR-009's "detectable" requirement. */
  subjectId: string;
  /** Every competency this subject defines. MUST be a superset consistent with the manifest's own
   *  competencyIds summary (used for GradePicker/skillTable-style display, mirrors today's
   *  curriculum.ts exports). */
  competencies: Competency[];
  /** Every exercise plugin this subject registers, validated the same way today's
   *  createRegistry/validatePluginRegistry already validate plugins against competencies —
   *  reused unchanged, just fed subject-sourced data instead of statically-imported data. */
  plugins: Plugin[];
  /** Registration entrypoint. Called once per subject load; MUST be idempotent (framework may
   *  call it again on a retry after a transient failure). */
  register(): void | Promise<void>;
}

/** The subject bundle's default export — what the framework's dynamic import() resolves to. */
export type SubjectEntry = () => SubjectModule | Promise<SubjectModule>;
