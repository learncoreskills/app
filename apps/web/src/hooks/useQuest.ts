import { useSyncExternalStore } from "react";

import { emptyQuest, getQuest, subscribeQuest, updateQuest, type Quest } from "../storage/quest.js";

export { befriend, recordReview, recordRound } from "../storage/quest.js";
export type { Quest, ReviewRecord } from "../storage/quest.js";

const NOBODY = emptyQuest();

/** The child's quest (spec 095), live on every screen, and a way to change it. Components use this, never storage/*. */
export function useQuest(childId: string | null): { quest: Quest; change: (change: (quest: Quest) => Quest) => void } {
  const quest = useSyncExternalStore(subscribeQuest, () => (childId === null ? NOBODY : getQuest(childId)));
  return {
    quest,
    change: (fn) => {
      if (childId !== null) updateQuest(childId, fn);
    },
  };
}
