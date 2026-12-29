import { isStorageAvailable } from "@learncoreskills/progress-store";
import { useEffect, useState } from "react";

/**
 * Checks once at startup whether IndexedDB-backed progress storage is reachable and writable
 * (FR-015, contracts/progress-store.md). Starts `true` (optimistic — the common case, and this
 * feature's checkpoint requires the shell to never block on it) and flips to `false` only if the
 * check resolves that way, so `StorageUnavailableNotice` can render.
 */
export function useStorageAvailable(): boolean {
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void isStorageAvailable().then((result) => {
      if (!cancelled) setAvailable(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return available;
}
