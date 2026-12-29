import type { Competency, Subject } from "@learncoreskills/competency-model";

import { FIRST_SUBJECT_ID } from "../session/subjectDirectory.js";
import { getLoadedSubjectModule, loadedSubjects, subscribeToSubjectLoader } from "../session/subjectLoader.js";

export const mathematicsSubject: Subject = {
  id: "mathematics",
  nameKey: "subject.mathematics.name",
};

/** 022-home-subjects-navigation: every subject offered on the home page's subjects list. */
export const allSubjects: Subject[] = [mathematicsSubject];

/** English fallback display text — `subjectLabelFor()` (subjectSyllabus.ts) resolves the actual
 *  translated label via `mathematicsSubject.nameKey`/`resolveContent()`, falling back to this
 *  value only if no translation entry exists yet (someimprovements.md #13). */
export const subjectLabels: Record<string, string> = {
  mathematics: "Mathematics",
};

interface MathSubjectModuleShape {
  mathematicsAreas: MathematicsArea[];
  getMathematicsAreaForCompetency: (competency: Competency) => string | undefined;
}

function loadedMathModule(): MathSubjectModuleShape | undefined {
  return getLoadedSubjectModule(FIRST_SUBJECT_ID) as
    | (MathSubjectModuleShape & { subjectId: string })
    | undefined;
}

export interface MathematicsArea {
  /** Stable key, also the second segment of a `math.<areaKey>.*` competency id. */
  areaKey: string;
  /** Translation key (Constitution Principle VII) — not yet resolved by an i18n layer. */
  nameKey: string;
  /** Hardcoded English display text, same convention as the rest of the app pre-i18n. */
  label: string;
}

/**
 * Every competency the currently-loaded subject(s) know about — empty until one finishes
 * loading (subjectLoader.ts), per FR-002. A real (non-Proxy) array kept in sync with the loader by
 * mutation (see exerciseRegistry.ts for why a Proxy-based live view isn't used — it doesn't play
 * correctly with Array.prototype methods). Every existing consumer (`useMastery`, the radar
 * charts, AdvancementReport, TopicMasteryTags, seo/routes.ts) keeps reading `allCompetencies`
 * exactly as before this feature, automatically seeing the populated list once mathematics
 * becomes `ready`.
 */
export const allCompetencies: Competency[] = [];

/**
 * The top-level mathematics areas (012-progression-radar-chart, one radar axis per area),
 * relocated to subjects/mathematics along with the rest of its competency data
 * (029-independent-deployment) — kept in sync the same way as `allCompetencies`.
 */
export const mathematicsAreas: MathematicsArea[] = [];

subscribeToSubjectLoader(() => {
  syncCurriculumFromLoader();
});
syncCurriculumFromLoader();

function syncCurriculumFromLoader(): void {
  allCompetencies.length = 0;
  allCompetencies.push(...loadedSubjects().flatMap((mod) => mod.competencies));
  mathematicsAreas.length = 0;
  mathematicsAreas.push(...(loadedMathModule()?.mathematicsAreas ?? []));
}

/**
 * Maps a competency to one of `mathematicsAreas`'s keys — delegates to the loaded mathematics
 * subject's own implementation once loaded; returns `undefined` (no match) before that, same as
 * it would for any competency whose id doesn't resolve to a known area.
 */
export function getMathematicsAreaForCompetency(competency: Competency): string | undefined {
  return loadedMathModule()?.getMathematicsAreaForCompetency(competency);
}
