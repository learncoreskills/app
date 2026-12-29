import { useEffect } from "react";

import { creatures, lookOf, worldOf } from "../domain/sea/creatures.js";
import { friendLook } from "../domain/sea/friendQuest.js";
import type { Atlas } from "../report/atlasModel.js";
import { befriend, type Quest } from "./useQuest.js";

/** Brings each friend the stars have earned, at its step, as soon as they are there. Nobody ever shrinks. */
export function useFriends(atlases: readonly Atlas[], change: (change: (quest: Quest) => Quest) => void): void {
  const earned = creatures().flatMap((creature) => {
    const world = worldOf(creature);
    const look = Math.max(0, ...atlases.map((atlas) => friendLook(atlas, world)));
    return look > 0 ? [{ id: creature.id, look }] : [];
  });
  useEffect(
    () =>
      change((quest) =>
        earned.reduce((q, { id, look }) => (q.friends.includes(id) && lookOf(q, id) >= look ? q : befriend(q, id, look as never)), quest),
      ),
    [earned.map((e) => `${e.id}${e.look}`).join()],
  );
}
