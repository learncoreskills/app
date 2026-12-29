import { useEffect, useMemo, useState } from "react";

import { prepareActivities } from "../domain/session/exerciseRegistry.js";

/** Whether these activities can ask questions yet; downloads them when they cannot (096, W5). */
export function usePrepared(keys: readonly string[]): "ready" | "loading" | "failed" {
  const id = keys.join("|");
  const waiting = useMemo(() => prepareActivities(keys), [id]);
  const [ended, setEnded] = useState<{ waiting: Promise<void>; ok: boolean } | null>(null);
  useEffect(() => {
    let gone = false;
    const end = (ok: boolean) => () => {
      if (!gone) setEnded({ waiting: waiting!, ok });
    };
    waiting?.then(end(true), end(false));
    return () => {
      gone = true;
    };
  }, [waiting]);
  if (waiting === undefined) return "ready";
  if (ended?.waiting !== waiting) return "loading";
  return ended.ok ? "ready" : "failed";
}
