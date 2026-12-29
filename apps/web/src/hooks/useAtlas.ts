import { useEffect, useMemo, useSyncExternalStore } from "react";

import { allCompetencies } from "../domain/curriculum/curriculum.js";
import type { OpenSea } from "../domain/sea/seaWorlds.js";
import { FIRST_SUBJECT_ID } from "../domain/session/subjectDirectory.js";
import { getLoadedSubjectModule, getSubjectLoadState, loadSubject, subscribeToSubjectLoader } from "../domain/session/subjectLoader.js";
import { deriveAtlas, starsInAtlas, type Atlas } from "../report/atlasModel.js";
import { mergeStars } from "../storage/quest.js";
import { useTranslation } from "../i18n/useTranslation.js";
import { useMasterySignals, useProgressHydrated } from "./useMasterySignals.js";
import { useQuest } from "./useQuest.js";

export interface SeaProgress {
  sea: OpenSea;
  /** Null with no child. Without islands until the subject has loaded. */
  atlas: Atlas | null;
  ready: boolean;
}

/**
 * The child's seas: islands → grades → stops, from the same syllabus rows the parent report uses and the saved star
 * record (spec 095). Loads the subjects, and is worked out again when one finishes loading (the topic and competency
 * lists are filled in place), when new answers are saved and when a round earns stars.
 *
 * The first time mathematics has everything, stars that earlier history is worth are written to the record, once:
 * after that the record alone decides, so old answers dropping out of the saved history never take a star away. No
 * other subject has history from before the record.
 */
export function useAtlases(childId: string | null, seas: readonly OpenSea[]): SeaProgress[] {
  const { lang } = useTranslation();
  const readMasterySignals = useMasterySignals();
  useEffect(() => {
    for (const sea of seas) void loadSubject(sea.subjectId);
  }, [seas]);
  const states = useSyncExternalStore(subscribeToSubjectLoader, () => seas.map((sea) => getSubjectLoadState(sea.subjectId)).join());
  const hydrated = useProgressHydrated(childId);
  const { quest, change } = useQuest(childId);
  const { stars, backfilled } = quest;
  const modules = seas.map((sea) => getLoadedSubjectModule(sea.subjectId));
  const progress = useMemo(
    () =>
      seas.map((sea): SeaProgress => {
        const record = { stars, backfilled: backfilled || sea.subjectId !== FIRST_SUBJECT_ID };
        return {
          sea,
          atlas: childId === null ? null : deriveAtlas(readMasterySignals(childId), allCompetencies, lang, record, sea),
          ready: getSubjectLoadState(sea.subjectId) === "ready",
        };
      }),
    // `states` and `modules` are deliberate dependencies, see the comment above.
    [childId, lang, readMasterySignals, seas, states, stars, backfilled, ...modules],
  );
  const first = progress.find((p) => p.sea.subjectId === FIRST_SUBJECT_ID);
  useEffect(() => {
    const atlas = first?.atlas ?? null;
    if (first?.ready !== true || !hydrated || backfilled || atlas === null || atlas.worlds.length === 0) return;
    change((q) => ({ ...q, stars: mergeStars(q.stars, starsInAtlas(atlas)), backfilled: true }));
  }, [first?.ready, hydrated, backfilled, first?.atlas]);
  return progress;
}

/** One sea; see `useAtlases`. */
export function useAtlas(childId: string | null, sea: OpenSea): SeaProgress {
  const seas = useMemo(() => [sea], [sea]);
  return useAtlases(childId, seas)[0]!;
}
