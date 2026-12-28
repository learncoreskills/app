import { useEffect } from "react";

import type { Look } from "../domain/sea/growth.js";
import { lookEarned } from "../domain/sea/questLogic.js";
import type { Atlas } from "../report/atlasModel.js";
import type { Quest } from "./useQuest.js";

/** Lets the child's creatures grow as soon as a grade is finished, or was finished before growing existed. */
export function useGrowth(atlases: readonly Atlas[], change: (change: (quest: Quest) => Quest) => void): void {
  const earned = Math.max(1, ...atlases.map(lookEarned)) as Look;
  useEffect(() => change((q) => (earned > q.look ? { ...q, look: earned } : q)), [earned]);
}
