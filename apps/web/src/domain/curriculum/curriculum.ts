import type { Competency, Subject } from "@learncoreskills/competency-model";

import { getLoadedSubjectModule, subscribeToSubjectLoader } from "../session/subjectLoader.js";

/** The only subject this feature introduces (FR-013) — mathematics is the sole subject with real
 *  tracked content today. Its own competency/area data lives in the subjects/mathematics repo
 *  (029-independent-deployment) and is read here as a live view over whatever the runtime loader
 *  has resolved, rather than statically imported. */
const MATH_SUBJECT_ID = "math";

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
  competencies: Competency[];
  mathematicsAreas: MathematicsArea[];
  getMathematicsAreaForCompetency: (competency: Competency) => string | undefined;
}

function loadedMathModule(): MathSubjectModuleShape | undefined {
  return getLoadedSubjectModule(MATH_SUBJECT_ID) as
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
 * Every competency the currently-loaded subject(s) know about — empty until mathematics finishes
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
  const mod = loadedMathModule();
  allCompetencies.length = 0;
  allCompetencies.push(...(mod?.competencies ?? []));
  mathematicsAreas.length = 0;
  mathematicsAreas.push(...(mod?.mathematicsAreas ?? []));
}

/**
 * Maps a competency to one of `mathematicsAreas`'s keys — delegates to the loaded mathematics
 * subject's own implementation once loaded; returns `undefined` (no match) before that, same as
 * it would for any competency whose id doesn't resolve to a known area.
 */
export function getMathematicsAreaForCompetency(competency: Competency): string | undefined {
  return loadedMathModule()?.getMathematicsAreaForCompetency(competency);
}
