import { useMemo } from "react";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { deriveAtlas, type Atlas } from "../report/atlasModel.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { useMasterySignals } from "./useMasterySignals.js";
import { useSubjectLoadState } from "./useSubjectLoadState.js";

/**
 * The child's Explorer Atlas (080): worlds → continents → countries, from the same syllabus rows
 * the parent report uses. Re-derived when the mathematics module finishes loading (the topic and
 * competency lists are filled in place) and whenever new answers are saved. Null with no child.
 */
export function useAtlas(childId: string | null): { atlas: Atlas | null; ready: boolean } {
  const { lang } = useTranslation();
  const readMasterySignals = useMasterySignals();
  const { state, module } = useSubjectLoadState("math");
  const atlas = useMemo(
    () => (childId === null ? null : deriveAtlas(readMasterySignals(childId), allCompetencies, lang)),
    // `module` is a deliberate dependency, see the doc comment above.
    [childId, lang, readMasterySignals, module],
  );
  return { atlas, ready: state === "ready" };
}
