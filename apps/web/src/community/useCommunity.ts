import { useEffect, useState } from "react";

import { siteConfig } from "../config/siteConfig.js";
import { useOpenSeas } from "../domain/sea/seaWorlds.js";
import { getQuest, subscribeQuest } from "../storage/quest.js";
import { earnedCards } from "./cards.js";
import { fetchPopularity, flushPendingDeletes, sendCards } from "./client.js";
import { getJoin } from "./store.js";

/** Mounted once: sends a joined child's new cards as they are earned. Nothing happens for anyone else. */
export function useCommunitySync(childId: string | null): void {
  const seas = useOpenSeas();
  useEffect(() => {
    void flushPendingDeletes().catch(() => {});
  }, []);
  useEffect(() => {
    if (childId === null) return;
    const send = () => void sendCards(childId, earnedCards(getQuest(childId).friends, seas));
    send();
    return subscribeQuest(send);
  }, [childId, seas]);
}

/** How many players found each card, for a joined child only; null otherwise or when the service is down. */
export function usePopularity(childId: string | null): Record<string, number> | null {
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const joined = siteConfig.communityEnabled && childId !== null && getJoin(childId) !== null;
  useEffect(() => {
    if (!joined) return;
    let shown = true;
    void fetchPopularity().then(
      (next) => shown && setCounts(next),
      () => {},
    );
    return () => {
      shown = false;
    };
  }, [joined]);
  return joined ? counts : null;
}
