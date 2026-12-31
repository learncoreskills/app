/** Spec 100: playing without a profile. Everything a guest does is kept under one id on this device and
 *  moves to the first profile created. */
import { deleteChildProgress, getChildAnswers, recordAnswer } from "@learncoreskills/progress-store";

import { mathTipsKey } from "./mathTipsProgress.js";
import { clear, hydrateProgress } from "./progressCache.js";
import { questKey } from "./quest.js";

export const GUEST_ID = "guest";

export async function adoptGuestProgress(childId: string, storage: Storage = window.localStorage): Promise<void> {
  // The small records first and at once, so the screen that follows already reads them.
  for (const keyOf of [questKey, mathTipsKey]) {
    const value = storage.getItem(keyOf(GUEST_ID));
    if (value === null) continue;
    storage.setItem(keyOf(childId), value);
    storage.removeItem(keyOf(GUEST_ID));
  }
  try {
    for (const entry of await getChildAnswers(GUEST_ID)) {
      await recordAnswer({ ...entry, childId });
    }
    await deleteChildProgress(GUEST_ID);
  } catch {
    // Storage unavailable: nothing was kept for the guest, so there is nothing to move.
  }
  clear(GUEST_ID);
  await hydrateProgress(childId);
}
