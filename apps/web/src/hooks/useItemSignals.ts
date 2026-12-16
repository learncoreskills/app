import { useEffect, useRef, useState } from "react";

import type { SignalItem } from "@learncoreskills/child-export";

import { loadSignals, markConfusing, recordAbandoned } from "../storage/practiceSignals.js";

/** A question left sooner than this was not really seen (an accidental tap, or React's dev double mount). */
export const MIN_ABANDON_MS = 2000;

/**
 * The opt-in signals of the question on screen (spec 093 US9): lets the child flag it as confusing, and
 * notes it as abandoned when the practice screen or the page is left while it is still unanswered.
 * Does nothing unless a parent turned the signals on.
 */
export function useItemSignals(childId: string, item: SignalItem | undefined, answered: boolean) {
  const [enabled] = useState(() => loadSignals(childId) !== null);
  const [markedId, setMarkedId] = useState<string | null>(null);
  const current = useRef<{ item: SignalItem | undefined; answered: boolean; shownAt: number }>({
    item: undefined,
    answered: true,
    shownAt: 0,
  });

  useEffect(() => {
    const shownAt = current.current.item?.itemId === item?.itemId ? current.current.shownAt : Date.now();
    current.current = { item, answered, shownAt };
  });

  useEffect(() => {
    function flush(): void {
      const { item: left, answered: done, shownAt } = current.current;
      if (left !== undefined && !done && Date.now() - shownAt >= MIN_ABANDON_MS) recordAbandoned(childId, left);
    }
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [childId]);

  return {
    enabled,
    marked: item !== undefined && markedId === item.itemId,
    mark(): void {
      if (item === undefined) return;
      markConfusing(childId, item);
      setMarkedId(item.itemId);
    },
  };
}
