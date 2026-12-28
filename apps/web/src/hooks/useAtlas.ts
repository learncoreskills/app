import { useEffect, useMemo } from "react";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import { deriveAtlas, starsInAtlas, type Atlas } from "../report/atlasModel.js";
import { mergeStars } from "../storage/quest.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { useMasterySignals, useProgressHydrated } from "./useMasterySignals.js";
import { useQuest } from "./useQuest.js";
import { useSubjectLoadState } from "./useSubjectLoadState.js";

/**
 * The child's Math Sea: islands → grades → stops, from the same syllabus rows the parent report uses and the saved
 * star record (spec 095). Re-derived when the mathematics module finishes loading (the topic and competency lists
 * are filled in place), when new answers are saved and when a round earns stars. Null with no child.
 *
 * The first time it has everything, stars that earlier history is worth are written to the record, once: after that
 * the record alone decides, so old answers dropping out of the saved history never take a star away.
 */
export function useAtlas(childId: string | null): { atlas: Atlas | null; ready: boolean } {
  const { lang } = useTranslation();
  const readMasterySignals = useMasterySignals();
  const { state, module } = useSubjectLoadState("math");
  const hydrated = useProgressHydrated(childId);
  const { quest, change } = useQuest(childId);
  const { stars, backfilled } = quest;
  const atlas = useMemo(
    () => (childId === null ? null : deriveAtlas(readMasterySignals(childId), allCompetencies, lang, { stars, backfilled })),
    // `module` is a deliberate dependency, see the doc comment above.
    [childId, lang, readMasterySignals, module, stars, backfilled],
  );
  const ready = state === "ready";
  useEffect(() => {
    if (!ready || !hydrated || backfilled || atlas === null || atlas.worlds.length === 0) return;
    change((q) => ({ ...q, stars: mergeStars(q.stars, starsInAtlas(atlas)), backfilled: true }));
  }, [ready, hydrated, backfilled, atlas]);
  return { atlas, ready };
}
